import { useSyncExternalStore } from "react";
import type { Observable } from "@/core/observable";

export function useObservable<TState>(source: Observable<TState>, getServerSnapshot = source.getSnapshot): TState {
  return useSyncExternalStore(source.subscribe, source.getSnapshot, getServerSnapshot);
}
