"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { session as service } from "../services";

interface Props {
  /** Participante atual; vazio na entrada, quando a identificação é obrigatória. */
  current: string;
  onClose: () => void;
  /** Chamado depois de `onClose` quando um novo participante é informado. */
  onIdentified: () => void;
}

/** Identifica quem fará os testes. Só pode ser fechado sem resposta ao trocar de participante. */
export function ParticipantDialog({ current, onClose, onIdentified }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const required = current === "";

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("participant") as HTMLInputElement;
    if (!input.value.trim()) {
      input.value = "";
      input.reportValidity();
      return;
    }
    const changed = input.value.trim() !== current;
    service.setParticipant(input.value);
    onClose();
    if (changed) onIdentified();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="participant-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!required) onClose();
      }}
      onKeyDown={(event) => {
        // O navegador fecharia o modal no segundo Esc mesmo com o cancelamento impedido.
        if (event.key === "Escape" && required) event.preventDefault();
      }}
      className="text-ink backdrop:bg-ink/25 m-auto w-[min(27rem,calc(100vw-2rem))] rounded-3xl bg-white p-8 shadow-[0_24px_60px_-20px_rgb(15_26_48/0.45)] transition-opacity duration-200 backdrop:backdrop-blur-md starting:opacity-0"
    >
      <form onSubmit={save} className="grid gap-6">
        <div className="grid gap-2">
          <h2 id="participant-title" className="text-2xl font-bold tracking-tight text-balance">
            {required ? "Informe o ID para começar" : "Trocar participante"}
          </h2>
          <p className="text-slate text-pretty">
            {required
              ? "Use um computador com teclado e som ligado."
              : "Os testes voltam a aparecer como não feitos. Os resultados não são apagados."}
          </p>
        </div>
        <div className="grid gap-2">
          <label htmlFor="participant" className="font-semibold">
            ID do participante
          </label>
          <input
            id="participant"
            name="participant"
            required
            autoFocus
            maxLength={120}
            autoComplete="off"
            className="border-line bg-paper/40 focus-visible:border-accent focus-visible:outline-accent/25 w-full rounded-xl border-2 px-4 py-3 text-lg focus-visible:outline-4 focus-visible:outline-offset-0"
          />
        </div>
        <div className="grid gap-2">
          <button
            type="submit"
            className="bg-accent rounded-xl px-5 py-3 text-lg font-semibold text-white transition-colors hover:bg-[#1a30b8]"
          >
            Continuar
          </button>
          {!required && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate hover:text-ink rounded-xl px-5 py-2 font-semibold"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
