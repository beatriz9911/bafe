import type { TestId } from "@/battery/catalog";

/** Nome do anexo e do download; inclui o teste para os seis arquivos não se sobrescreverem. */
export function resultFileName(participant: string, testId: TestId): string {
  const safe = participant.replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^[-.]+|[-.]+$/g, "");
  return `resultados-${safe || "participante"}-${testId}.csv`;
}

/** BOM: faz o Excel reconhecer os acentos em UTF-8. */
export const withBom = (csv: string) => `\uFEFF${csv}`;
