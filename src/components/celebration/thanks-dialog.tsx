"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { PrimaryButton } from "../runner/ui";
import { SuccessBadge } from "./success-badge";

/** Um símbolo de cada teste: juntos, viram o check do final. */
const TOKENS: { key: string; className: string; content?: ReactNode }[] = [
  { key: "go", className: "bg-square rounded-full" },
  { key: "digit", className: "bg-deck rounded-2xl text-3xl font-bold", content: "7" },
  { key: "food", className: "bg-deck rounded-2xl text-3xl", content: "👄" },
  { key: "nogo", className: "bg-nogo rounded-full" },
  { key: "square", className: "bg-flash rounded-xl" },
  { key: "voice", className: "bg-deck rounded-2xl", content: <Wave /> },
];

function Wave() {
  return (
    <span className="flex h-7 items-center gap-1">
      {[45, 100, 65, 85].map((height) => (
        <span key={height} className="bg-glow w-1 rounded-full" style={{ height: `${height}%` }} />
      ))}
    </span>
  );
}

/** Agradecimento em tela cheia, aberto sobre o painel quando os seis testes terminam. */
export function ThanksDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="thanks-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="on-night bg-night animate-reveal m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden text-white backdrop:bg-transparent"
    >
      <div className="grid min-h-full place-content-center justify-items-center gap-6 px-6 py-8 text-center">
        <div className="relative grid size-[calc(var(--orbit)*2+4.5rem)] place-items-center [--orbit:min(9.5rem,20vh)]">
          <div aria-hidden className="animate-orbit absolute inset-0">
            {TOKENS.map(({ key, className, content }, i) => (
              <span
                key={key}
                className="animate-gather absolute top-1/2 left-1/2 -mt-7 -ml-7"
                style={{ "--angle": `${i * 60}deg`, animationDelay: `${200 + i * 70}ms` } as CSSProperties}
              >
                <span className={`animate-orbit-back grid size-14 place-items-center ${className}`}>{content}</span>
              </span>
            ))}
          </div>
          <SuccessBadge delay={1900} count={220} power={1500} rainFor={6000} />
        </div>
        <h2
          id="thanks-title"
          className="animate-rise text-5xl font-bold tracking-tight text-balance sm:text-6xl"
          style={{ "--delay": "2200ms" } as CSSProperties}
        >
          Obrigado por participar!
        </h2>
        <p
          className="animate-rise text-mist max-w-[34ch] text-2xl leading-snug text-balance"
          style={{ "--delay": "2400ms" } as CSSProperties}
        >
          Você concluiu os seis testes. Sua participação é muito importante para a pesquisa.
        </p>
        <div className="animate-rise mt-2" style={{ "--delay": "2700ms" } as CSSProperties}>
          <PrimaryButton onClick={onClose}>Fechar</PrimaryButton>
        </div>
      </div>
    </dialog>
  );
}
