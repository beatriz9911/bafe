export interface Playback {
  /** Início e fim previstos, na linha do tempo de `performance.now()`. */
  readonly startsAt: number;
  readonly endsAt: number;
  stop(): void;
}

export interface AudioPlayer {
  unlock(): Promise<void>;
  load(clips: readonly string[]): Promise<void>;
  /** Toca os áudios em sequência, com `gapMs` de silêncio entre um e outro. */
  playSequence(clips: readonly string[], gapMs?: number): Playback;
  /** Toca um áudio a cada `cycleMs`, em horários fixos. */
  playOnGrid(clips: readonly string[], cycleMs: number): Playback;
  beep(frequency: number): void;
}

const LEAD_SECONDS = 0.02;
const GRID_LEAD_SECONDS = 0.2;

/**
 * Um único AudioContext para toda a bateria. Os áudios são decodificados antes
 * do teste e agendados no relógio do hardware de som, não com `setTimeout`.
 */
export class AudioEngine implements AudioPlayer {
  private context: AudioContext | null = null;
  private readonly buffers = new Map<string, AudioBuffer>();

  constructor(private readonly baseUrl = "/audio") {}

  async unlock(): Promise<void> {
    const context = this.ensureContext();
    if (context.state !== "running") await context.resume();
  }

  async load(clips: readonly string[]): Promise<void> {
    const context = this.ensureContext();
    const missing = [...new Set(clips)].filter((clip) => !this.buffers.has(clip));
    await Promise.all(
      missing.map(async (clip) => {
        const response = await fetch(`${this.baseUrl}/${clip}`);
        if (!response.ok) throw new Error(`Falha ao carregar o áudio ${clip}`);
        this.buffers.set(clip, await context.decodeAudioData(await response.arrayBuffer()));
      }),
    );
  }

  playSequence(clips: readonly string[], gapMs = 0): Playback {
    let offset = 0;
    const offsets = clips.map((clip) => {
      const start = offset;
      offset += this.buffer(clip).duration + gapMs / 1000;
      return start;
    });
    return this.schedule(clips, offsets, LEAD_SECONDS);
  }

  playOnGrid(clips: readonly string[], cycleMs: number): Playback {
    return this.schedule(
      clips,
      clips.map((_, index) => (index * cycleMs) / 1000),
      GRID_LEAD_SECONDS,
    );
  }

  beep(frequency: number): void {
    const context = this.ensureContext();
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.1);
  }

  private schedule(clips: readonly string[], offsets: readonly number[], lead: number): Playback {
    const context = this.ensureContext();
    const start = context.currentTime + lead;
    let end = start;
    const sources = clips.map((clip, index) => {
      const source = context.createBufferSource();
      source.buffer = this.buffer(clip);
      source.connect(context.destination);
      source.start(start + offsets[index]);
      end = start + offsets[index] + source.buffer.duration;
      return source;
    });
    return {
      startsAt: this.toPageTime(start),
      endsAt: this.toPageTime(end),
      stop: () => sources.forEach((source) => source.stop()),
    };
  }

  /** Converte o relógio do áudio (s) para o relógio da página (ms), já com a latência de saída. */
  private toPageTime(audioTime: number): number {
    const context = this.ensureContext();
    const stamp = context.getOutputTimestamp?.();
    if (!stamp?.performanceTime || stamp.contextTime === undefined) {
      return performance.now() + (audioTime - context.currentTime) * 1000;
    }
    return stamp.performanceTime + (audioTime - stamp.contextTime) * 1000;
  }

  private buffer(clip: string): AudioBuffer {
    const buffer = this.buffers.get(clip);
    if (!buffer) throw new Error(`Áudio não carregado: ${clip}`);
    return buffer;
  }

  private ensureContext(): AudioContext {
    this.context ??= new AudioContext();
    return this.context;
  }
}
