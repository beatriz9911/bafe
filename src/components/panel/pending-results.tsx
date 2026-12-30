"use client";

import { CATALOG } from "@/battery/catalog";
import type { SessionView } from "@/session/battery-session";
import { downloadResult } from "../download-result";
import { session as service } from "../services";

/** Resultados que falharam no envio continuam neste navegador até chegarem ao e-mail. */
export function PendingResults({ session }: { session: SessionView }) {
  if (session.pending.length === 0) return null;
  return (
    <section
      aria-labelledby="pending-title"
      className="border-nogo grid gap-x-10 gap-y-3 rounded-2xl border-2 bg-white px-5 py-4 lg:grid-cols-[17rem_1fr]"
    >
      <div>
        <h2 id="pending-title" className="font-bold">
          Resultados não enviados
        </h2>
        <p className="text-slate">Guardados neste navegador.</p>
      </div>
      <ul className="divide-line max-h-32 divide-y overflow-y-auto">
        {session.pending.map((result) => {
          const sending = session.sending.includes(result.id);
          return (
            <li key={result.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-2">
              <p className="min-w-0 break-words">
                <span className="font-semibold">ID {result.participant}</span>{" "}
                <span className="text-slate">{CATALOG[result.testId].title}</span>
              </p>
              <div className="text-accent flex gap-5 pr-2 font-semibold">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void service.send(result.id)}
                  className="underline-offset-4 hover:underline disabled:opacity-60"
                >
                  {sending ? "Enviando…" : "Reenviar"}
                </button>
                <button
                  type="button"
                  onClick={() => downloadResult(result)}
                  className="underline-offset-4 hover:underline"
                >
                  Baixar CSV
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
