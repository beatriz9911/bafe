import type { AudioPlayer } from "../audio-engine";
import type { CsvRow } from "../csv";
import type { KeyPress } from "../keyboard";
import { Observable } from "../observable";
import { Scheduler } from "../scheduler";

export type Phase = "training" | "official";

export interface BlockContext {
  readonly audio: AudioPlayer;
}

/** Uma sequência contínua de itens (treino ou teste oficial) de qualquer tarefa. */
export abstract class Block<TView = unknown> extends Observable<TView> {
  readonly rows: CsvRow[] = [];
  onComplete: () => void = () => {};
  protected readonly scheduler = new Scheduler();

  protected constructor(
    initialView: TView,
    protected readonly context: BlockContext,
  ) {
    super(initialView);
  }

  abstract start(): void;

  /** Devolve `true` quando a tecla pertence à tarefa. */
  abstract handleKey(press: KeyPress): boolean;

  dispose(): void {
    this.scheduler.clear();
  }

  protected complete(): void {
    this.dispose();
    this.onComplete();
  }
}
