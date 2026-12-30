import type { Playback } from "../audio-engine";
import type { KeyPress } from "../keyboard";
import { Block, type BlockContext, type Phase } from "./block";

export type Direction = "direct" | "inverse";
export type SpanStage = "preparing" | "presenting" | "answering" | "retry";

export interface SpanConfig {
  /** Sequências na ordem em que são apresentadas, em pares do mesmo tamanho. */
  sequences: readonly (readonly number[])[];
  direction: Direction;
  phase: Phase;
}

const RETRY_FEEDBACK_MS = 2000;
const ITEMS_PER_PAIR = 2;

export function expectedAnswer(presented: readonly number[], direction: Direction): number[] {
  return direction === "direct" ? [...presented] : [...presented].reverse();
}

/** Regras comuns do span: treino repete até acertar; o teste para após 2 erros no mesmo par. */
abstract class SpanBlock<TView extends { stage: SpanStage }> extends Block<TView> {
  protected answer: number[] = [];
  private index = 0;
  private errorsInPair = 0;

  protected constructor(
    initialView: TView,
    context: BlockContext,
    protected readonly config: SpanConfig,
  ) {
    super(initialView, context);
  }

  /** Apresenta a sequência e chama `openAnswer` ao terminar. */
  protected abstract present(sequence: readonly number[]): void;
  protected abstract sequenceColumn(presented: readonly number[], expected: readonly number[]): object;
  protected abstract clearAnswerFeedback(): void;

  start(): void {
    this.presentCurrent();
  }

  submit(): void {
    if (this.getSnapshot().stage !== "answering") return;
    const presented = this.config.sequences[this.index];
    const expected = expectedAnswer(presented, this.config.direction);
    const correct = expected.length === this.answer.length && expected.every((n, i) => n === this.answer[i]);

    if (this.config.phase === "training" && !correct) {
      this.clearAnswerFeedback();
      this.signalError();
      this.setStage("retry");
      this.scheduler.after(RETRY_FEEDBACK_MS, () => this.presentCurrent());
      return;
    }
    if (this.config.phase === "official") {
      this.rows.push({
        etapa: this.config.direction === "direct" ? "direta" : "inversa",
        span: presented.length,
        ...this.sequenceColumn(presented, expected),
        resposta_usuario: this.answer.join(" "),
        acertou: correct ? "sim" : "nao",
      });
      if (!correct) this.errorsInPair++;
    }
    this.goToNext();
  }

  /** Som ao errar no treino; só a versão visual tem um. */
  protected signalError(): void {}

  protected openAnswer(): void {
    this.setStage("answering");
  }

  protected setStage(stage: SpanStage): void {
    this.setState({ ...this.getSnapshot(), stage });
  }

  private goToNext(): void {
    this.index++;
    const pairFinished = this.index % ITEMS_PER_PAIR === 0;
    const failedPair = pairFinished && this.errorsInPair >= ITEMS_PER_PAIR;
    if (failedPair || this.index >= this.config.sequences.length) {
      this.complete();
      return;
    }
    if (pairFinished) this.errorsInPair = 0;
    this.presentCurrent();
  }

  private presentCurrent(): void {
    this.answer = [];
    this.clearAnswerFeedback();
    this.setStage("preparing");
    this.present(this.config.sequences[this.index]);
  }
}

export interface SpanVisualView {
  kind: "span-visual";
  stage: SpanStage;
  flashing: number | null;
  selected: readonly number[];
  justReset: boolean;
}

export class SpanVisualBlock extends SpanBlock<SpanVisualView> {
  private static readonly PREPARE_MS = 1200;
  private static readonly FLASH_MS = 850;
  private static readonly GAP_MS = 450;
  private static readonly SELECTED_MS = 600;
  private static readonly RESET_NOTICE_MS = 1000;

  constructor(context: BlockContext, config: SpanConfig) {
    super({ kind: "span-visual", stage: "preparing", flashing: null, selected: [], justReset: false }, context, config);
  }

  select(square: number): void {
    if (this.getSnapshot().stage !== "answering") return;
    this.answer.push(square);
    this.context.audio.beep(550);
    this.patch({ selected: [...this.getSnapshot().selected, square], justReset: false });
    this.scheduler.after(SpanVisualBlock.SELECTED_MS, () => {
      const [, ...rest] = this.getSnapshot().selected;
      this.patch({ selected: rest });
    });
  }

  reset(): void {
    if (this.getSnapshot().stage !== "answering") return;
    this.scheduler.clear();
    this.answer = [];
    this.context.audio.beep(330);
    this.patch({ selected: [], justReset: true });
    this.scheduler.after(SpanVisualBlock.RESET_NOTICE_MS, () => this.patch({ justReset: false }));
  }

  handleKey(): boolean {
    return false;
  }

  protected present(sequence: readonly number[]): void {
    const { PREPARE_MS, FLASH_MS, GAP_MS } = SpanVisualBlock;
    this.scheduler.after(PREPARE_MS, () => {
      this.setStage("presenting");
      this.flash(sequence, 0, performance.now(), FLASH_MS, GAP_MS);
    });
  }

  protected clearAnswerFeedback(): void {
    this.scheduler.clear();
    this.patch({ selected: [], flashing: null, justReset: false });
  }

  protected override signalError(): void {
    this.context.audio.beep(330);
  }

  protected sequenceColumn(_presented: readonly number[], expected: readonly number[]): object {
    return { sequencia_esperada: expected.join(" ") };
  }

  private flash(sequence: readonly number[], index: number, startsAt: number, on: number, off: number): void {
    if (index >= sequence.length) {
      this.openAnswer();
      return;
    }
    this.context.audio.beep(440);
    this.patch({ flashing: sequence[index] });
    this.scheduler.at(startsAt + on, () => this.patch({ flashing: null }));
    const next = startsAt + on + off;
    this.scheduler.at(next, () => this.flash(sequence, index + 1, next, on, off));
  }
}

export interface SpanAuditoryView {
  kind: "span-auditory";
  stage: SpanStage;
  lastDigit: number | null;
}

export class SpanAuditoryBlock extends SpanBlock<SpanAuditoryView> {
  private static readonly PREPARE_MS = 2000;
  private static readonly GAP_MS = 1000;
  private static readonly DIGIT_VISIBLE_MS = 1000;
  private playback: Playback | null = null;
  private cancelHide: () => void = () => {};

  constructor(
    context: BlockContext,
    config: SpanConfig,
    private readonly clipOf: (digit: number) => string,
  ) {
    super({ kind: "span-auditory", stage: "preparing", lastDigit: null }, context, config);
  }

  reset(): void {
    if (this.getSnapshot().stage !== "answering") return;
    this.answer = [];
    this.clearAnswerFeedback();
  }

  /** Dígitos só valem na fase de resposta; teclas durante o áudio são ignoradas. */
  handleKey(press: KeyPress): boolean {
    if (press.code === "Space") {
      if (!press.repeat) this.submit();
      return true;
    }
    if (!/^[0-9]$/.test(press.key)) return false;
    if (this.getSnapshot().stage === "answering" && !press.repeat) this.type(Number(press.key));
    return true;
  }

  override dispose(): void {
    super.dispose();
    this.playback?.stop();
    this.playback = null;
  }

  protected present(sequence: readonly number[]): void {
    const { PREPARE_MS, GAP_MS } = SpanAuditoryBlock;
    this.scheduler.after(PREPARE_MS, () => {
      this.setStage("presenting");
      this.playback = this.context.audio.playSequence(sequence.map(this.clipOf), GAP_MS);
      this.scheduler.at(this.playback.endsAt + GAP_MS, () => this.openAnswer());
    });
  }

  protected clearAnswerFeedback(): void {
    this.cancelHide();
    this.patch({ lastDigit: null });
  }

  protected sequenceColumn(presented: readonly number[]): object {
    return { sequencia_apresentada: presented.join(" ") };
  }

  private type(digit: number): void {
    this.answer.push(digit);
    this.cancelHide();
    this.patch({ lastDigit: digit });
    this.cancelHide = this.scheduler.after(SpanAuditoryBlock.DIGIT_VISIBLE_MS, () => this.patch({ lastDigit: null }));
  }
}
