import type { TestId } from "@/battery/catalog";
import { DEFINITIONS } from "@/battery/definitions";
import { AudioEngine } from "@/core/audio-engine";
import { Experiment, type ExperimentDefinition } from "@/core/experiment";
import { isAdmin } from "@/session/admin";
import { BatterySession } from "@/session/battery-session";
import { ApiResultSender } from "@/session/result-sender";

const audio = new AudioEngine();

/** Referências mantidas para as imagens não saírem da memória durante o teste. */
const imageCache = new Map<string, HTMLImageElement>();

async function loadImages(urls: readonly string[]): Promise<void> {
  await Promise.all(
    urls.map(async (url) => {
      if (imageCache.has(url)) return;
      const image = new Image();
      image.src = url;
      await image.decode();
      imageCache.set(url, image);
    }),
  );
}

export const session = new BatterySession(new ApiResultSender(), () => ({
  tab: window.sessionStorage,
  device: window.localStorage,
}));

export function createExperiment(id: TestId): Experiment<TestId> {
  const definition: ExperimentDefinition<TestId> = DEFINITIONS[id];
  const experiment = new Experiment(definition, {
    audio,
    loadImages,
    skipWaits: isAdmin(session.getSnapshot().participant),
  });
  experiment.onFinish = (result) => void session.submit(result);
  return experiment;
}
