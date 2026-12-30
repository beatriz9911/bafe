import type { Playback } from "../audio-engine";
import type { CsvRow } from "../csv";
import type { KeyPress } from "../keyboard";
import { Block, type BlockContext, type Phase } from "./block";

export type AnswerKey = "a" | "l";
export type SwitchingStage = 1 | 2 | 3;
export type KeyFeedback = { key: AnswerKey; result: "neutral" | "correct" | "wrong" } | null;

export interface SwitchingTrial {
  correctKey: AnswerKey;
  /** A regra mudou em relação ao item anterior. */
  isSwitch: boolean;
}

/** Marca as trocas comparando cada regra com a anterior, em vez de anotá-las à mão. */
export function markSwitches<T extends object>(items: readonly T[], ruleOf: (item: T) => string) {
  return items.map((item, i) => ({ ...item, isSwitch: i > 0 && ruleOf(items[i - 1]) !== ruleOf(item) }));
}

const NEXT_TRIAL_MS = 150;

abstract class TaskSwitchingBlock<
  TTrial extends SwitchingTrial,
  TView extends { trialIndex: number; feedback: KeyFeedback },
> extends Block<TView> {
  private errors = 0;
  private locked = false;
  private clearFeedback: () => void = () => {};

  protected constructor(
    initialView: TView,
    context: BlockContext,
    protected readonly trials: readonly TTrial[],
    private readonly phase: Phase,
    private readonly wrong: { feedbackMs: number; locksInput: boolean },
  ) {
    super(initialView, context);
  }

  protected abstract presentTrial(trial: TTrial): void;
  protected abstract toRow(trial: TTrial, answeredAt: number, errors: number): CsvRow;
  protected onWrong(): void {}

  start(): void {
    this.openTrial(0);
  }

  handleKey(press: KeyPress): boolean {
    const key = press.key.toLowerCase();
    if (key !== "a" && key !== "l") return false;
    // `locked` também cobre a pausa após o acerto: um toque duplo não registra o item duas vezes.
    if (!press.repeat && !this.locked) this.answer(key, press.time);
    return true;
  }

  private answer(key: AnswerKey, time: number): void {
    const { trialIndex } = this.getSnapshot();
    const trial = this.trials[trialIndex];
    this.clearFeedback();

    if (key !== trial.correctKey) {
      this.errors++;
      this.locked = this.wrong.locksInput;
      this.showFeedback({ key, result: "wrong" });
      this.onWrong();
      this.clearFeedback = this.scheduler.after(this.wrong.feedbackMs, () => {
        this.locked = false;
        this.showFeedback(null);
      });
      return;
    }

    this.locked = true;
    this.rows.push(this.toRow(trial, time, this.errors));
    this.showFeedback({ key, result: this.phase === "training" ? "correct" : "neutral" });
    this.scheduler.after(NEXT_TRIAL_MS, () => this.openTrial(trialIndex + 1));
  }

  private openTrial(index: number): void {
    if (index >= this.trials.length) {
      this.complete();
      return;
    }
    this.errors = 0;
    this.locked = false;
    this.setState({ ...this.getSnapshot(), trialIndex: index, feedback: null });
    this.presentTrial(this.trials[index]);
  }

  private showFeedback(feedback: KeyFeedback): void {
    this.setState({ ...this.getSnapshot(), feedback });
  }
}

export type Criterion = "Temperatura" | "Sabor";

export interface FoodTrial extends SwitchingTrial {
  word: string;
  image: string;
  criterion: Criterion;
}

export interface TaskSwitchingVisualView {
  kind: "task-switching-visual";
  stage: SwitchingStage;
  trials: readonly FoodTrial[];
  trialIndex: number;
  feedback: KeyFeedback;
}

export class TaskSwitchingVisualBlock extends TaskSwitchingBlock<FoodTrial, TaskSwitchingVisualView> {
  private onset = 0;

  constructor(
    context: BlockContext,
    private readonly stage: SwitchingStage,
    trials: readonly FoodTrial[],
    phase: Phase,
  ) {
    super({ kind: "task-switching-visual", stage, trials, trialIndex: 0, feedback: null }, context, trials, phase, {
      feedbackMs: 500,
      locksInput: true,
    });
  }

  protected presentTrial(): void {
    this.onset = performance.now();
  }

  protected toRow(trial: FoodTrial, answeredAt: number, errors: number): CsvRow {
    return {
      etapa: this.stage,
      palavra: trial.word,
      criterio: trial.criterion,
      eh_troca: this.stage < 3 ? "" : trial.isSwitch ? "sim" : "nao",
      tempo_reacao_ms: Math.round(answeredAt - this.onset),
      numero_erros: errors,
      tecla_correta: trial.correctKey,
    };
  }
}

export type Voice = "masculina" | "feminina";

export interface VoiceTrial extends SwitchingTrial {
  digit: number;
  voice: Voice;
  clip: string;
}

export interface TaskSwitchingAuditoryView {
  kind: "task-switching-auditory";
  stage: SwitchingStage;
  trialIndex: number;
  feedback: KeyFeedback;
}

export class TaskSwitchingAuditoryBlock extends TaskSwitchingBlock<VoiceTrial, TaskSwitchingAuditoryView> {
  private playback: Playback | null = null;

  constructor(
    context: BlockContext,
    private readonly stage: SwitchingStage,
    trials: readonly VoiceTrial[],
    phase: Phase,
    private readonly errorClip: string,
  ) {
    super({ kind: "task-switching-auditory", stage, trialIndex: 0, feedback: null }, context, trials, phase, {
      feedbackMs: 300,
      locksInput: false,
    });
  }

  override dispose(): void {
    super.dispose();
    this.playback?.stop();
    this.playback = null;
  }

  protected presentTrial(trial: VoiceTrial): void {
    this.playback?.stop();
    this.playback = this.context.audio.playSequence([trial.clip]);
  }

  protected override onWrong(): void {
    this.context.audio.playSequence([this.errorClip]);
  }

  /**
   * `tempo_reacao_ms` conta a partir do FIM do áudio, como no teste original;
   * fica negativo quando a pessoa responde antes de o número terminar.
   * `tempo_desde_inicio_ms` conta a partir do início do mesmo áudio.
   */
  protected toRow(trial: VoiceTrial, answeredAt: number, errors: number): CsvRow {
    const { startsAt, endsAt } = this.playback!;
    return {
      etapa: this.stage,
      numero: trial.digit,
      voz: trial.voice,
      tarefa: this.stage < 3 ? "" : trial.voice === "masculina" ? "par_impar" : "maior_menor",
      tempo_reacao_ms: Math.round(answeredAt - endsAt),
      numero_erros: errors,
      eh_troca: trial.isSwitch ? "sim" : "nao",
      tempo_desde_inicio_ms: Math.round(answeredAt - startsAt),
    };
  }
}
