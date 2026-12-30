import { AUDITORY_MEANINGS, CUES, VISUAL_MEANINGS, type KeyMeanings } from "@/battery/task-switching";
import type { KeyFeedback, TaskSwitchingAuditoryBlock, TaskSwitchingVisualBlock } from "@/core/blocks/task-switching";
import { useObservable } from "../use-observable";
import { KeyCap, Screen, SpeakerIcon } from "./ui";

export function TaskSwitchingVisualScreen({ block }: { block: TaskSwitchingVisualBlock }) {
  const { stage, trials, trialIndex, feedback } = useObservable(block);
  const { word, image, criterion } = trials[trialIndex];
  const cue = CUES[criterion];
  return (
    <Screen>
      <div className="grid w-full max-w-4xl justify-items-center gap-6">
        <span role="img" aria-label={cue.label} className="text-7xl leading-none">
          {cue.symbol}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element -- pré-carregada; otimização tardia atrasaria o estímulo */}
        <img
          src={image}
          alt={word}
          decoding="sync"
          width={800}
          height={436}
          className="w-[432px] max-w-full rounded-lg"
        />
        <div className="text-alert h-20 text-center" role="status">
          {feedback?.result === "wrong" && (
            <>
              <p className="text-5xl leading-none font-bold">X</p>
              <p className="mt-1 text-lg">Tente novamente</p>
            </>
          )}
        </div>
        <Keys meanings={VISUAL_MEANINGS[stage]} feedback={feedback} />
      </div>
    </Screen>
  );
}

export function TaskSwitchingAuditoryScreen({ block }: { block: TaskSwitchingAuditoryBlock }) {
  const { stage, feedback } = useObservable(block);
  return (
    <Screen>
      <div className="grid w-full max-w-4xl justify-items-center gap-16">
        <div className={feedback?.result === "wrong" ? "text-alert" : ""}>
          <SpeakerIcon />
        </div>
        <Keys meanings={AUDITORY_MEANINGS[stage]} feedback={feedback} />
      </div>
    </Screen>
  );
}

function Keys({ meanings, feedback }: { meanings: KeyMeanings; feedback: KeyFeedback }) {
  return (
    <div className="flex w-full justify-between gap-6 text-center text-2xl font-bold">
      {(["a", "l"] as const).map((key) => (
        <div key={key} className="grid max-w-64 flex-1 content-start justify-items-center gap-3">
          <KeyCap tone={feedback?.key === key ? feedback.result : "idle"}>{key.toUpperCase()}</KeyCap>
          <span className="whitespace-pre-line">{meanings[key]}</span>
        </div>
      ))}
    </div>
  );
}
