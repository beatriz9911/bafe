export interface KeyPress {
  key: string;
  code: string;
  /** Instante do evento na mesma linha do tempo de `performance.now()`. */
  time: number;
  /** Verdadeiro quando o sistema repete a tecla por ela estar segurada. */
  repeat: boolean;
}

export type StartKeys = "space" | "a-l";

export function isStartKey(press: KeyPress, keys: StartKeys): boolean {
  if (press.repeat) return false;
  return keys === "space" ? press.code === "Space" : /^[al]$/i.test(press.key);
}

/** Reconhece o código que o avaliador digita para interromper o teste. */
export class AbortCodeDetector {
  private buffer = "";
  private lastTime = 0;

  constructor(
    private readonly code = "0001",
    private readonly timeoutMs = 2000,
  ) {}

  push(press: KeyPress): boolean {
    if (press.repeat || !/^[a-z0-9]$/i.test(press.key)) return false;
    if (press.time - this.lastTime > this.timeoutMs) this.buffer = "";
    this.lastTime = press.time;
    this.buffer = (this.buffer + press.key.toLowerCase()).slice(-this.code.length);
    if (this.buffer !== this.code) return false;
    this.buffer = "";
    return true;
  }
}
