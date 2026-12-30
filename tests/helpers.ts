import { vi } from "vitest";
import type { AudioPlayer, Playback } from "@/core/audio-engine";
import type { KeyPress } from "@/core/keyboard";

/** Áudio simulado: todo clipe dura 500 ms e começa imediatamente. */
export class FakeAudio implements AudioPlayer {
  static readonly CLIP_MS = 500;
  readonly played: string[] = [];
  readonly beeps: number[] = [];
  stopped = 0;

  async unlock() {}
  async load() {}

  playSequence(clips: readonly string[], gapMs = 0): Playback {
    return this.playback(clips, clips.length * FakeAudio.CLIP_MS + (clips.length - 1) * gapMs);
  }

  playOnGrid(clips: readonly string[], cycleMs: number): Playback {
    return this.playback(clips, (clips.length - 1) * cycleMs + FakeAudio.CLIP_MS);
  }

  beep(frequency: number) {
    this.beeps.push(frequency);
  }

  private playback(clips: readonly string[], duration: number): Playback {
    this.played.push(...clips);
    const startsAt = performance.now();
    return { startsAt, endsAt: startsAt + duration, stop: () => void this.stopped++ };
  }
}

export function press(key: string, options: Partial<KeyPress> = {}): KeyPress {
  return {
    key,
    code: key === " " ? "Space" : `Key${key.toUpperCase()}`,
    time: performance.now(),
    repeat: false,
    ...options,
  };
}

export const wait = (ms: number) => vi.advanceTimersByTime(ms);

export const parseCsv = (csv: string) => {
  const [header, ...lines] = csv.split("\n").map((line) => line.split(";"));
  return lines.map((cells) => Object.fromEntries(header.map((column, i) => [column, cells[i]])));
};
