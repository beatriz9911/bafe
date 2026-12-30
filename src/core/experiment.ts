import { AudioCheck, type AudioCheckConfig } from "./audio-check";
import type { Block, BlockContext, Phase } from "./blocks/block";
import { toCsv } from "./csv";
import { AbortCodeDetector, isStartKey, type KeyPress, type StartKeys } from "./keyboard";
import { Observable } from "./observable";
import { Scheduler } from "./scheduler";

export interface BriefingRule {
  /** Tecla ou amostra do estímulo que identifica a regra. */
  marker: { type: "key"; label: string } | { type: "swatch"; color: "go" | "nogo" };
  title: string;
  text?: string;
}

/** Tela de texto entre os blocos. Trechos entre `**` aparecem em destaque. */
export interface Briefing {
  title: string;
  /** Contexto da etapa. */
  paragraphs?: readonly string[];
  /** O que a pessoa deve fazer, em destaque. */
  task?: string;
  /** Instruções em ordem, numeradas na tela. */
  steps?: readonly string[];
  rules?: readonly BriefingRule[];
  notes?: readonly string[];
  action: string;
  /** Segundos de espera obrigatória, para ler ou descansar, antes de liberar o botão e o teclado. */
  waitSeconds?: number;
  /** Texto do botão durante a espera. */
  waitLabel?: string;
}

export type Step =
  | { kind: "audio-check"; config: AudioCheckConfig }
  | { kind: "briefing"; briefing: Briefing }
  | { kind: "block"; phase: Phase; create: (context: BlockContext) => Block };

export interface ExperimentDefinition<TId extends string = string> {
  id: TId;
  title: string;
  startKeys: StartKeys;
  csvColumns: readonly string[];
  assets: { audio?: readonly string[]; images?: readonly string[] };
  steps: readonly Step[];
}

export interface ExperimentResult<TId extends string = string> {
  testId: TId;
  csv: string;
  aborted: boolean;
}

export type ActiveStep =
  | { kind: "audio-check"; check: AudioCheck }
  | { kind: "briefing"; briefing: Briefing; secondsLeft: number }
  | { kind: "block"; block: Block };

export type ExperimentView =
  | { status: "loading" | "load-failed" | "finished" | "discarded" }
  | { status: "running"; stepIndex: number; step: ActiveStep };

export interface ExperimentContext extends BlockContext {
  loadImages(urls: readonly string[]): Promise<void>;
  /** Libera os botões sem a espera obrigatória; os tempos dos blocos não mudam. */
  skipWaits?: boolean;
}

/** Conduz uma pessoa pelas etapas de um teste, do áudio de verificação ao resultado. */
export class Experiment<TId extends string = string> extends Observable<ExperimentView> {
  onFinish: (result: ExperimentResult<TId>) => void = () => {};
  private stepIndex = -1;
  private readonly officialBlocks: Block[] = [];
  private readonly abortCode = new AbortCodeDetector();
  private readonly scheduler = new Scheduler();
  private disposed = false;

  constructor(
    readonly definition: ExperimentDefinition<TId>,
    private readonly context: ExperimentContext,
  ) {
    super({ status: "loading" });
  }

  /** Deve ser chamado a partir de um clique: é o que autoriza o navegador a tocar som. */
  async start(): Promise<void> {
    this.setState({ status: "loading" });
    const { audio = [], images = [] } = this.definition.assets;
    try {
      await Promise.all([this.context.audio.unlock(), this.context.audio.load(audio), this.context.loadImages(images)]);
    } catch (error) {
      console.error(error);
      if (!this.disposed) this.setState({ status: "load-failed" });
      return;
    }
    if (!this.disposed) this.goTo(0);
  }

  /** Só é possível sair livremente antes de o primeiro bloco oficial começar. */
  get canLeave(): boolean {
    return this.officialBlocks.length === 0;
  }

  /** Avança a partir do áudio aprovado ou de uma tela de instruções. */
  advance(): void {
    const view = this.getSnapshot();
    if (view.status !== "running") return;
    const { step } = view;
    if (step.kind === "block") return;
    if (step.kind === "briefing" && step.secondsLeft > 0) return;
    if (step.kind === "audio-check" && step.check.getSnapshot().status !== "passed") return;
    this.goTo(this.stepIndex + 1);
  }

  /** Devolve `true` quando a tecla foi usada e o comportamento padrão deve ser cancelado. */
  handleKey(press: KeyPress): boolean {
    const view = this.getSnapshot();
    if (view.status !== "running") return false;
    if (this.abortCode.push(press)) {
      this.abort();
      return true;
    }
    const { step } = view;
    if (step.kind === "block") return step.block.handleKey(press);
    if (step.kind === "audio-check" && step.check.getSnapshot().status !== "passed") return step.check.handleKey(press);
    if (isStartKey(press, this.definition.startKeys)) {
      this.advance();
      return true;
    }
    return press.code === "Space";
  }

  /** Interrompe o teste. Respostas oficiais já dadas são enviadas; sem elas, nada é registrado. */
  abort(): void {
    const hasRows = this.officialBlocks.some((block) => block.rows.length > 0);
    this.dispose();
    if (hasRows) this.finish(true);
    else this.setState({ status: "discarded" });
  }

  dispose(): void {
    this.disposed = true;
    this.disposeStep();
  }

  private goTo(index: number): void {
    this.disposeStep();
    this.stepIndex = index;
    const step = this.definition.steps[index];
    if (!step) {
      this.finish(false);
      return;
    }
    switch (step.kind) {
      case "audio-check":
        this.show({ kind: "audio-check", check: new AudioCheck(step.config, this.context.audio) });
        break;
      case "briefing":
        this.showBriefing(step.briefing, this.context.skipWaits ? 0 : (step.briefing.waitSeconds ?? 0));
        break;
      case "block": {
        const block = step.create(this.context);
        if (step.phase === "official") this.officialBlocks.push(block);
        block.onComplete = () => this.goTo(index + 1);
        this.show({ kind: "block", block });
        block.start();
        break;
      }
    }
  }

  private showBriefing(briefing: Briefing, secondsLeft: number): void {
    this.show({ kind: "briefing", briefing, secondsLeft });
    if (secondsLeft > 0) {
      this.scheduler.after(1000, () => this.showBriefing(briefing, secondsLeft - 1));
    }
  }

  private show(step: ActiveStep): void {
    this.setState({ status: "running", stepIndex: this.stepIndex, step });
  }

  private disposeStep(): void {
    this.scheduler.clear();
    const view = this.getSnapshot();
    if (view.status !== "running") return;
    if (view.step.kind === "block") view.step.block.dispose();
    if (view.step.kind === "audio-check") view.step.check.dispose();
  }

  private finish(aborted: boolean): void {
    const rows = this.officialBlocks.flatMap((block) => block.rows);
    const { id, csvColumns } = this.definition;
    // Numera pela primeira coluna; no span ela é a etapa, que a própria linha preenche.
    const [indexColumn] = csvColumns;
    const csv = toCsv(
      csvColumns,
      rows.map((row, i) => ({ [indexColumn]: i + 1, ...row })),
    );
    this.setState({ status: "finished" });
    this.onFinish({ testId: id, csv, aborted });
  }
}
