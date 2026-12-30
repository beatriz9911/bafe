import type { CSSProperties } from "react";
import type { StartKeys } from "@/core/keyboard";
import { PrimaryButton } from "./ui";

const HINT: Record<StartKeys, string> = {
  space: "ou pressione a barra de espaço",
  "a-l": "ou pressione A ou L",
};

interface Props {
  label: string;
  startKeys: StartKeys;
  /** Contagem que mantém o botão bloqueado, em segundos. */
  wait?: { seconds?: number; left: number; label?: string };
  onStart: () => void;
}

export function StartButton({ label, startKeys, wait, onStart }: Props) {
  if (!wait?.left) {
    return (
      <div className="grid justify-items-center gap-3">
        <PrimaryButton onClick={onStart}>{label}</PrimaryButton>
        <span className="text-mist text-lg">{HINT[startKeys]}</span>
      </div>
    );
  }
  return (
    <div className="grid justify-items-center gap-3">
      <PrimaryButton disabled>
        <span className="tabular-nums">
          {wait.label ?? "Aguarde"} ({wait.left} s)
        </span>
      </PrimaryButton>
      <span aria-hidden className="bg-edge my-[11px] h-1.5 w-60 overflow-hidden rounded-full">
        <span
          className="countdown-fill bg-glow block h-full origin-left rounded-full"
          style={{ "--duration": `${wait.seconds}s` } as CSSProperties}
        />
      </span>
    </div>
  );
}
