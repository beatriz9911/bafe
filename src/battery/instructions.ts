import type { Briefing } from "@/core/experiment";

/** Ritmo de quem lê rápido; a média de um adulto é de 3 a 4 palavras por segundo. */
const WORDS_PER_SECOND = 4;
const MIN_SECONDS = 5;
const MAX_SECONDS = 20;

/** Espera entre o fim do treino e o início do teste oficial, igual nos seis testes. */
export const BEFORE_OFFICIAL_SECONDS = 5;

/** Tela de instruções: o botão só é liberado depois do tempo mínimo de leitura. */
export function instructions(content: Omit<Briefing, "action" | "waitSeconds" | "waitLabel">): Briefing {
  return {
    ...content,
    action: "Estou pronto",
    waitLabel: "Leia as instruções",
    waitSeconds: Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.ceil(countWords(content) / WORDS_PER_SECOND))),
  };
}

function countWords({
  title,
  paragraphs = [],
  task = "",
  steps = [],
  rules = [],
  notes = [],
}: Omit<Briefing, "action">) {
  const texts = [title, ...paragraphs, task, ...steps, ...rules.flatMap((r) => [r.title, r.text ?? ""]), ...notes];
  return texts.join(" ").split(/\s+/).filter(Boolean).length;
}
