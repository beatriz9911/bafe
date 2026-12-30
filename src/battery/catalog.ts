/** Ordem obrigatória da bateria: cada teste só é liberado quando o anterior termina. */
export const TEST_IDS = [
  "go-nogo-visual",
  "go-nogo-auditivo",
  "task-switching-visual",
  "task-switching-auditivo",
  "span-visual",
  "span-auditivo",
] as const;

export type TestId = (typeof TEST_IDS)[number];

interface CatalogEntry {
  title: string;
  /** Nome usado no remetente do e-mail, igual ao dos seis sites originais. */
  emailLabel: string;
  modality: "visual" | "auditory";
  csvColumns: readonly string[];
}

/** Dados compartilhados entre o painel, os testes e o servidor de envio. */
export const CATALOG: Record<TestId, CatalogEntry> = {
  "go-nogo-visual": {
    title: "Go / No-Go Visual",
    emailLabel: "Go/No-Go VISUAL",
    modality: "visual",
    csvColumns: ["indice", "tipo_estimulo", "tempo_reacao_ms", "status", "estimativa_tempo_min"],
  },
  "go-nogo-auditivo": {
    title: "Go / No-Go Auditivo",
    emailLabel: "Go/No-Go AUDITIVO",
    modality: "auditory",
    csvColumns: ["indice", "palavra", "tipo", "pressionou", "tempo_reacao_ms", "status"],
  },
  "span-visual": {
    title: "Span Visual",
    emailLabel: "Span VISUAL",
    modality: "visual",
    csvColumns: ["etapa", "span", "sequencia_esperada", "resposta_usuario", "acertou"],
  },
  "span-auditivo": {
    title: "Span Auditivo",
    emailLabel: "Span AUDITIVO",
    modality: "auditory",
    csvColumns: ["etapa", "span", "sequencia_apresentada", "resposta_usuario", "acertou"],
  },
  "task-switching-visual": {
    title: "Task Switching Visual",
    emailLabel: "Task-Switching VISUAL",
    modality: "visual",
    csvColumns: [
      "indice_trial",
      "etapa",
      "palavra",
      "criterio",
      "eh_troca",
      "tempo_reacao_ms",
      "numero_erros",
      "tecla_correta",
    ],
  },
  "task-switching-auditivo": {
    title: "Task Switching Auditivo",
    emailLabel: "Task-Switching AUDITIVO",
    modality: "auditory",
    csvColumns: [
      "indice",
      "etapa",
      "numero",
      "voz",
      "tarefa",
      "tempo_reacao_ms",
      "numero_erros",
      "eh_troca",
      "tempo_desde_inicio_ms",
    ],
  },
};

/** Primeiro teste ainda não feito, o único liberado além dos concluídos. */
export function nextTest(done: readonly TestId[]): TestId | null {
  return TEST_IDS.find((id) => !done.includes(id)) ?? null;
}
