import type { GoNoGoAuditoryBlock, GoNoGoVisualBlock } from "@/core/blocks/go-nogo";
import { useObservable } from "../use-observable";
import { Screen, SpeakerIcon } from "./ui";

/** Cruz de fixação e círculo de 180 px, no mesmo fundo dos outros testes (no original, era preto). */
export function GoNoGoVisualScreen({ block }: { block: GoNoGoVisualBlock }) {
  const { stimulus } = useObservable(block);
  return (
    <main className="fixed inset-0 grid cursor-none place-items-center bg-night">
      {stimulus ? (
        <div
          data-stimulus={stimulus}
          className={`size-[180px] rounded-full ${stimulus === "go" ? "bg-go" : "bg-nogo"}`}
        />
      ) : (
        <div className="text-[4rem] leading-none font-extralight text-white">+</div>
      )}
    </main>
  );
}

export function GoNoGoAuditoryScreen({ block }: { block: GoNoGoAuditoryBlock }) {
  const { preparing, pressCount } = useObservable(block);
  return (
    <Screen>
      {preparing ? (
        <p className="text-5xl font-bold">Prepare-se!</p>
      ) : (
        <div key={pressCount} className={`rounded-full p-10 ${pressCount > 0 ? "animate-acknowledge" : ""}`}>
          <SpeakerIcon />
        </div>
      )}
    </Screen>
  );
}
