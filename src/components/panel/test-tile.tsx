import type { ReactNode } from "react";
import { CATALOG, type TestId } from "@/battery/catalog";
import { CheckIcon } from "../check-icon";
import { StimulusPreview } from "./stimulus-preview";

/** `next` é o teste da vez; `open`, os liberados fora de ordem no modo admin. */
export type TileStatus = "done" | "next" | "open" | "locked";

/** Miniatura clara nos testes visuais e escura nos auditivos. */
const PREVIEW_SURFACE = { visual: "bg-[#f1f4f9]", auditory: "bg-ink text-white" };

const RAISED =
  "bg-white shadow-[0_1px_2px_rgb(15_26_48/0.06),0_10px_24px_-16px_rgb(15_26_48/0.35)] hover:shadow-[0_1px_2px_rgb(15_26_48/0.06),0_16px_32px_-14px_rgb(15_26_48/0.45)]";

const TILE: Record<TileStatus, string> = {
  done: `${RAISED} border-[#16a34a]`,
  next: `${RAISED} border-accent`,
  open: `${RAISED} border-transparent`,
  locked: "border-transparent bg-white/55",
};

interface Props {
  id: TestId;
  position: number;
  status: TileStatus;
  onOpen: () => void;
}

/** Mostra só o nome do teste: descrever a tarefa aqui anteciparia as instruções ao participante. */
export function TestTile({ id, position, status, onOpen }: Props) {
  const { title, modality } = CATALOG[id];
  const locked = status === "locked";
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={locked}
      className={`${TILE[status]} grid content-start gap-4 rounded-2xl border-[3px] p-2.5 text-left transition-shadow disabled:cursor-not-allowed`}
    >
      <span
        aria-hidden
        className={`${PREVIEW_SURFACE[modality]} relative grid h-32 w-full place-items-center overflow-hidden rounded-xl ${locked ? "opacity-60" : ""}`}
      >
        <span className={locked ? "blur-[9px]" : ""}>
          <StimulusPreview id={id} />
        </span>
      </span>
      <span className="grid justify-items-start gap-1.5 px-2.5 pb-2.5">
        <span className={`text-xl leading-tight font-bold tracking-tight ${locked ? "text-slate" : ""}`}>
          {position}. {title}
        </span>
        <Status status={status} />
      </span>
    </button>
  );
}

function Status({ status }: { status: TileStatus }) {
  switch (status) {
    case "done":
      return (
        <Pill className="bg-done text-white">
          <CheckIcon className="size-4" />
          Concluído
        </Pill>
      );
    case "next":
    case "open":
      return <Pill className="bg-accent text-white">Iniciar</Pill>;
    case "locked":
      return (
        <span className="text-slate flex h-7 items-center gap-1.5 font-semibold">
          <LockIcon />
          Bloqueado
        </span>
      );
  }
}

function Pill({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`${className} flex h-7 items-center gap-1 rounded-full px-3 font-semibold`}>{children}</span>;
}

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor" />
    </svg>
  );
}
