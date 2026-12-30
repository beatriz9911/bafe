/** Estado observável, compatível com `useSyncExternalStore` do React. */
export abstract class Observable<TState> {
  private readonly listeners = new Set<() => void>();

  protected constructor(private state: TState) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getSnapshot = (): TState => this.state;

  protected setState(next: TState): void {
    this.state = next;
    for (const listener of [...this.listeners]) listener();
  }

  protected patch(change: Partial<TState>): void {
    this.setState({ ...this.state, ...change });
  }
}
