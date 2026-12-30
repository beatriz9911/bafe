import { SQUARES } from "@/battery/span";
import type { SpanAuditoryBlock, SpanStage, SpanVisualBlock } from "@/core/blocks/span";
import { useObservable } from "../use-observable";
import { PrimaryButton, Screen, SecondaryButton, SpeakerIcon, TypedDigit } from "./ui";

const BOARD_MESSAGE: Record<SpanStage, string> = {
  preparing: "Prepare-se…",
  presenting: "Observe!",
  answering: "Sua vez!",
  retry: "Incorreto! Observe a sequência novamente.",
};

export function SpanVisualScreen({ block }: { block: SpanVisualBlock }) {
  const { stage, flashing, selected, justReset } = useObservable(block);
  const answering = stage === "answering";
  return (
    <Screen>
      <div className="grid w-full max-w-[1270px] gap-6">
        <p
          role="status"
          className={`text-center text-3xl font-bold ${stage === "retry" || justReset ? "text-alert" : ""}`}
        >
          {justReset ? "Seleção reiniciada!" : BOARD_MESSAGE[stage]}
        </p>
        <div className="border-edge relative aspect-video max-h-[60vh] w-full rounded-2xl border-2 bg-[#0f172a]">
          {SQUARES.map(({ id, x, y }) => {
            const lit = flashing === id || selected.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-label={`Quadrado ${id}`}
                data-lit={lit}
                onClick={() => block.select(id)}
                className={`absolute h-[65px] w-[85px] -translate-1/2 rounded-md ${
                  lit ? "bg-flash z-10 scale-110 shadow-[0_0_25px_#fbbf24]" : "bg-square shadow-[0_4px_0_#1d4ed8]"
                }`}
                style={{ left: `${x}%`, top: `${y}%` }}
              />
            );
          })}
        </div>
        <AnswerButtons visible={answering} onReset={() => block.reset()} onSubmit={() => block.submit()} />
      </div>
    </Screen>
  );
}

export function SpanAuditoryScreen({ block }: { block: SpanAuditoryBlock }) {
  const { stage, lastDigit } = useObservable(block);
  return (
    <Screen>
      <div className="grid justify-items-center gap-10 text-center">
        <div className="grid h-48 place-items-center" role={stage === "answering" ? undefined : "status"}>
          {stage === "preparing" && <p className="text-5xl font-bold">Prepare-se!</p>}
          {stage === "presenting" && <SpeakerIcon />}
          {stage === "answering" && <TypedDigit>{lastDigit}</TypedDigit>}
          {stage === "retry" && (
            <p className="text-alert text-3xl font-bold">Incorreto! Procure ouvir de novo, atentamente.</p>
          )}
        </div>
        <AnswerButtons visible={stage === "answering"} onReset={() => block.reset()} onSubmit={() => block.submit()} />
      </div>
    </Screen>
  );
}

function AnswerButtons(props: { visible: boolean; onReset: () => void; onSubmit: () => void }) {
  return (
    <div className={`flex justify-center gap-4 ${props.visible ? "" : "invisible"}`}>
      <SecondaryButton onClick={props.onReset}>Refazer</SecondaryButton>
      <PrimaryButton onClick={props.onSubmit}>Próximo</PrimaryButton>
    </div>
  );
}
