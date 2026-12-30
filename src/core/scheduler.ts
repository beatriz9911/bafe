/** Agrupa os timers de um bloco para que possam ser cancelados juntos (aborto, saída). */
export class Scheduler {
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  after(delayMs: number, task: () => void): () => void {
    const timer = setTimeout(
      () => {
        this.timers.delete(timer);
        task();
      },
      Math.max(0, delayMs),
    );
    this.timers.add(timer);
    return () => {
      clearTimeout(timer);
      this.timers.delete(timer);
    };
  }

  /** Agenda pelo relógio absoluto (`performance.now()`), sem acumular atraso entre estímulos. */
  at(timeMs: number, task: () => void): () => void {
    return this.after(timeMs - performance.now(), task);
  }

  clear(): void {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
  }
}
