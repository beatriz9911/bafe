import type { StoredResult } from "./battery-session";

export interface ResultSender {
  /** Resolve `true` somente quando o servidor confirma a entrega. */
  send(result: StoredResult): Promise<boolean>;
}

export class ApiResultSender implements ResultSender {
  constructor(private readonly url = "/api/resultados") {}

  async send({ id, testId, participant, csv, aborted }: StoredResult): Promise<boolean> {
    try {
      const response = await fetch(this.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, testId, participant, csv, aborted }),
      });
      if (!response.ok) console.error("Falha no envio:", response.status, await response.text());
      return response.ok;
    } catch (error) {
      console.error("Falha no envio:", error);
      return false;
    }
  }
}
