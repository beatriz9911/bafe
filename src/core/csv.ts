export type CsvValue = string | number;
export type CsvRow = Readonly<Record<string, CsvValue>>;

/** Separador ";" para o Excel em português abrir o arquivo já em colunas. */
export function toCsv(columns: readonly string[], rows: readonly CsvRow[]): string {
  const lines = rows.map((row) => columns.map((column) => row[column] ?? "").join(";"));
  return [columns.join(";"), ...lines].join("\n");
}
