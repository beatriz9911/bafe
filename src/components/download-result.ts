import type { StoredResult } from "@/session/battery-session";
import { resultFileName, withBom } from "@/session/result-file";

export function downloadResult({ participant, testId, csv }: StoredResult): void {
  const url = URL.createObjectURL(new Blob([withBom(csv)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = resultFileName(participant, testId);
  link.click();
  URL.revokeObjectURL(url);
}
