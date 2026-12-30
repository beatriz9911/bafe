import type { Playback } from "../audio-engine";
import type { CsvRow } from "../csv";
import type { KeyPress } from "../keyboard";
import { Block, type BlockContext } from "./block";

export interface GoNoGoTiming {
  /** Espera entre o início do bloco e o primeiro estímulo. */
  leadInMs: number;
  stimulusMs: number;
  /** Tempo após o início do estímulo em que a resposta ainda conta. */
  responseWindowMs: number;
  /** Intervalo entre o início de um estímulo e o início do próximo. */
  cycleMs: number;
}

/** A = acerto, O = omissão, E = erro por ação, OK = inibição correta. */
export type GoNoGoStatus = "A" | "O" | "E" | "OK";

abstract class GoNoGoBlock<TView> extends Block<TView> {
  private index = -1;
  private onset = 0;
  private firstOnset = 0;
  private awaitingResponse = false;

  protected constructor(
    initialView: TView,
    context: BlockContext,
    private readonly length: number,
    protected readonly timing: GoNoGoTiming,
  ) {
    super(initialView, context);
  }

  protected abstract isNoGo(index: number): boolean;
  protected abstract toRow(index: number, reactionMs: number | null, status: GoNoGoStatus): CsvRow;
  /** Prepara a apresentação e devolve o instante do primeiro estímulo. */
  protected abstract begin(): number;
  protected abstract showStimulus(index: number): void;
  protected abstract hideStimulus(): void;

  start(): void {
    this.scheduler.after(this.timing.leadInMs, () => {
      this.firstOnset = this.begin();
      this.scheduleTrial(0);
    });
  }

  handleKey(press: KeyPress): boolean {
    if (press.code !== "Space") return false;
    // Tecla segurada não é resposta: sem isto, manter a barra pressionada "acertaria" todos os itens.
    if (!press.repeat && this.awaitingResponse && press.time >= this.onset) {
      this.record(Math.round(press.time - this.onset));
      this.onResponse();
    }
    return true;
  }

  protected onResponse(): void {}

  private scheduleTrial(index: number): void {
    this.scheduler.at(this.onsetOf(index), () => this.openTrial(index));
  }

  private openTrial(index: number): void {
    this.closeTrial();
    if (index >= this.length) {
      this.complete();
      return;
    }
    this.index = index;
    this.onset = this.measureOnset(index);
    this.awaitingResponse = true;
    this.showStimulus(index);

    const { stimulusMs, responseWindowMs } = this.timing;
    this.scheduler.at(this.onset + stimulusMs, () => this.hideStimulus());
    this.scheduler.at(this.onset + responseWindowMs, () => {
      if (this.index === index) this.closeTrial();
    });
    this.scheduleTrial(index + 1);
  }

  protected onsetOf(index: number): number {
    return this.firstOnset + index * this.timing.cycleMs;
  }

  protected abstract measureOnset(index: number): number;

  private closeTrial(): void {
    if (this.awaitingResponse) this.record(null);
  }

  private record(reactionMs: number | null): void {
    this.awaitingResponse = false;
    const responded = reactionMs !== null;
    const status = this.isNoGo(this.index) ? (responded ? "E" : "OK") : responded ? "A" : "O";
    this.rows.push(this.toRow(this.index, reactionMs, status));
  }
}

export interface GoNoGoVisualView {
  kind: "go-nogo-visual";
  stimulus: "go" | "nogo" | null;
}

export class GoNoGoVisualBlock extends GoNoGoBlock<GoNoGoVisualView> {
  constructor(
    context: BlockContext,
    private readonly sequence: readonly ("G" | "N")[],
    timing: GoNoGoTiming,
  ) {
    super({ kind: "go-nogo-visual", stimulus: null }, context, sequence.length, timing);
  }

  protected isNoGo(index: number): boolean {
    return this.sequence[index] === "N";
  }

  protected begin(): number {
    return performance.now();
  }

  /** O atraso do timer não entra no tempo de reação: vale o instante em que o círculo aparece. */
  protected measureOnset(): number {
    return performance.now();
  }

  protected showStimulus(index: number): void {
    this.patch({ stimulus: this.isNoGo(index) ? "nogo" : "go" });
  }

  protected hideStimulus(): void {
    this.patch({ stimulus: null });
  }

  protected override onResponse(): void {
    this.hideStimulus();
  }

  protected toRow(index: number, reactionMs: number | null, status: GoNoGoStatus): CsvRow {
    return {
      tipo_estimulo: this.isNoGo(index) ? "No-Go" : "Go",
      tempo_reacao_ms: reactionMs ?? "",
      status,
      estimativa_tempo_min: "",
    };
  }
}

export interface GoNoGoAuditoryView {
  kind: "go-nogo-auditory";
  preparing: boolean;
  /** Muda a cada toque na barra, para a tela confirmar que a tecla foi registrada. */
  pressCount: number;
}

export class GoNoGoAuditoryBlock extends GoNoGoBlock<GoNoGoAuditoryView> {
  private playback: Playback | null = null;

  constructor(
    context: BlockContext,
    private readonly words: readonly string[],
    private readonly noGoWord: string,
    private readonly clipOf: (word: string) => string,
    timing: GoNoGoTiming,
  ) {
    super({ kind: "go-nogo-auditory", preparing: true, pressCount: 0 }, context, words.length, timing);
  }

  override handleKey(press: KeyPress): boolean {
    const handled = super.handleKey(press);
    if (handled && !press.repeat) this.patch({ pressCount: this.getSnapshot().pressCount + 1 });
    return handled;
  }

  override dispose(): void {
    super.dispose();
    this.playback?.stop();
    this.playback = null;
  }

  protected isNoGo(index: number): boolean {
    return this.words[index] === this.noGoWord;
  }

  protected begin(): number {
    this.patch({ preparing: false });
    this.playback = this.context.audio.playOnGrid(this.words.map(this.clipOf), this.timing.cycleMs);
    return this.playback.startsAt;
  }

  protected measureOnset(index: number): number {
    return this.onsetOf(index);
  }

  protected showStimulus(): void {}
  protected hideStimulus(): void {}

  protected toRow(index: number, reactionMs: number | null, status: GoNoGoStatus): CsvRow {
    return {
      palavra: this.words[index],
      tipo: this.isNoGo(index) ? "No-Go" : "Go",
      pressionou: reactionMs === null ? "nao" : "sim",
      tempo_reacao_ms: reactionMs ?? "",
      status,
    };
  }
}
