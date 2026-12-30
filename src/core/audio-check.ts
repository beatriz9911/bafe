import type { AudioPlayer } from "./audio-engine";
import type { KeyPress } from "./keyboard";
import { Observable } from "./observable";
import { Scheduler } from "./scheduler";

export interface AudioCheckConfig {
  instruction: string;
  /** `type`: digitar os números na ordem. `select`: marcar as opções ouvidas. */
  mode: "type" | "select";
  target: readonly string[];
  options: readonly { value: string; label: string }[];
  clipOf: (value: string) => string;
  gapMs: number;
}

export interface AudioCheckView {
  status: "idle" | "wrong" | "passed" | "blocked";
  playing: boolean;
  played: boolean;
  answer: readonly string[];
  /** Último número digitado; some sozinho, como na etapa de resposta do Span auditivo. */
  lastTyped: string | null;
}

const MAX_ATTEMPTS = 5;
const TYPED_VISIBLE_MS = 1000;

/** Verificação de som antes dos testes auditivos: 5 erros indicam problema no equipamento. */
export class AudioCheck extends Observable<AudioCheckView> {
  private attempts = 0;
  private readonly scheduler = new Scheduler();
  private cancelHide: () => void = () => {};

  constructor(
    readonly config: AudioCheckConfig,
    private readonly audio: AudioPlayer,
  ) {
    super({ status: "idle", playing: false, played: false, answer: [], lastTyped: null });
  }

  play(): void {
    const { playing } = this.getSnapshot();
    if (playing || this.isClosed) return;
    const { target, clipOf, gapMs } = this.config;
    const playback = this.audio.playSequence(target.map(clipOf), gapMs);
    this.patch({ playing: true, status: "idle" });
    this.scheduler.at(playback.endsAt, () => this.patch({ playing: false, played: true }));
  }

  toggle(value: string): void {
    const { answer } = this.getSnapshot();
    if (this.isClosed) return;
    if (answer.includes(value)) this.edit(answer.filter((item) => item !== value));
    else if (answer.length < this.config.target.length) this.edit([...answer, value]);
  }

  handleKey(press: KeyPress): boolean {
    const { answer, playing } = this.getSnapshot();
    if (this.config.mode !== "type" || this.isClosed || playing) return false;
    if (press.repeat || !/^[0-9]$/.test(press.key)) return false;
    this.edit([...answer, press.key]);
    this.cancelHide();
    this.patch({ lastTyped: press.key });
    this.cancelHide = this.scheduler.after(TYPED_VISIBLE_MS, () => this.patch({ lastTyped: null }));
    return true;
  }

  /** Apaga o que foi digitado, sem contar como tentativa. */
  reset(): void {
    if (!this.isClosed) this.edit([]);
  }

  get canVerify(): boolean {
    const { answer, playing, played } = this.getSnapshot();
    const { mode, target } = this.config;
    const answered = mode === "type" ? answer.length > 0 : answer.length === target.length;
    return !this.isClosed && played && !playing && answered;
  }

  verify(): void {
    if (!this.canVerify) return;
    const { answer } = this.getSnapshot();
    const { mode, target } = this.config;
    const correct =
      answer.length === target.length &&
      target.every((value, i) => (mode === "type" ? answer[i] === value : answer.includes(value)));
    if (correct) {
      this.patch({ status: "passed" });
      return;
    }
    this.attempts++;
    this.patch({ status: this.attempts >= MAX_ATTEMPTS ? "blocked" : "wrong", answer: [], lastTyped: null });
  }

  dispose(): void {
    this.scheduler.clear();
  }

  private get isClosed(): boolean {
    const { status } = this.getSnapshot();
    return status === "passed" || status === "blocked";
  }

  private edit(answer: readonly string[]): void {
    this.patch({ answer, status: "idle", lastTyped: null });
  }
}
