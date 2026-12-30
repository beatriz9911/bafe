"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const VISIBLE_MS = 4400;
const LEAVE_MS = 650;

const TITLE = "Boas-vindas";
/** Alturas das barras da onda sonora, em %. */
const WAVE = [22, 38, 60, 34, 78, 52, 96, 64, 40, 84, 56, 100, 70, 44, 88, 60, 36, 74, 48, 92, 58, 32, 50, 24];

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/**
 * Boas-vindas em tela cheia logo após informar o ID: os círculos do Go / No-Go
 * viram o fundo, e a onda dos testes auditivos acompanha o título.
 * Clique ou tecla pula para o painel.
 */
export function WelcomeDialog({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const timer = setTimeout(() => setLeaving(true), VISIBLE_MS);
    return () => {
      clearTimeout(timer);
      dialog?.close();
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onDone, LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving, onDone]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="welcome-title"
      onCancel={(event) => {
        event.preventDefault();
        setLeaving(true);
      }}
      onClick={() => setLeaving(true)}
      onKeyDown={(event) => {
        // A tecla que confirmou o ID pode ainda estar pressionada.
        if (!event.repeat) setLeaving(true);
      }}
      className={`bg-paper m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden text-white outline-none backdrop:bg-transparent ${leaving ? "[clip-path:circle(0%)]" : "[clip-path:circle(75%)]"} transition-[opacity,clip-path] duration-[250ms,650ms] ease-in-out starting:opacity-0`}
    >
      <div aria-hidden className="absolute inset-0 grid place-items-center">
        <div className="flex gap-28">
          <span className="animate-pop bg-accent size-22 rounded-full" style={delay(200)} />
          <span className="animate-pop bg-nogo size-22 rounded-full" style={delay(500)} />
        </div>
      </div>
      <div className="animate-flood bg-accent absolute inset-0" style={delay(350)} />

      <div className="relative grid min-h-full place-content-center justify-items-center gap-8 px-6 text-center">
        <div className="grid gap-3">
          <h2
            id="welcome-title"
            aria-label={TITLE}
            className="text-[clamp(3.25rem,11vw,8.5rem)] leading-none font-bold tracking-tight whitespace-nowrap"
          >
            {[...TITLE].map((letter, i) => (
              <span key={i} aria-hidden className="animate-rise inline-block" style={delay(1450 + i * 45)}>
                {letter}
              </span>
            ))}
          </h2>
          <p className="animate-rise text-xl text-balance sm:text-3xl" style={delay(2050)}>
            à bateria de testes cognitivos
          </p>
        </div>
        <div aria-hidden className="animate-rise flex h-20 items-center gap-1.5 sm:gap-2" style={delay(2200)}>
          {WAVE.map((height, i) => (
            <span
              key={i}
              className={`animate-wave w-1.5 rounded-full sm:w-2 ${i % 8 === 3 ? "bg-nogo" : "bg-glow"}`}
              style={{ height: `${height}%`, animationDelay: `${-i * 130}ms` }}
            />
          ))}
        </div>
      </div>
    </dialog>
  );
}
