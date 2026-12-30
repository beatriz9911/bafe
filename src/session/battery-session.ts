import type { TestId } from "@/battery/catalog";
import type { ExperimentResult } from "@/core/experiment";
import { Observable } from "@/core/observable";
import { isAdmin } from "./admin";
import type { ResultSender } from "./result-sender";

export interface StoredResult extends ExperimentResult<TestId> {
  id: string;
  participant: string;
  finishedAt: string;
}

export interface SessionView {
  /** Falso até a sessão guardada no navegador ser lida. */
  restored: boolean;
  participant: string;
  /** Testes já feitos por este participante nesta aba. */
  done: readonly TestId[];
  /** Resultados que ainda não chegaram ao e-mail da pesquisa, de qualquer participante. */
  pending: readonly StoredResult[];
  sending: readonly string[];
  /** Testes cujo último resultado o servidor confirmou ter entregue. */
  confirmed: readonly TestId[];
}

type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

const PARTICIPANT_KEY = "bateria:participante";
const PENDING_KEY = "bateria:pendentes";
/** Esperas entre as novas tentativas quando um envio falha. */
const RETRY_DELAYS_MS = [2000, 6000];
const EMPTY: SessionView = { restored: false, participant: "", done: [], pending: [], sending: [], confirmed: [] };

/**
 * Participante atual e entrega dos resultados. Todo resultado é gravado no
 * navegador antes do envio e só é apagado quando o servidor confirma. O que
 * falhar é reenviado sozinho ao abrir a página, ao voltar a internet e ao fim
 * do teste seguinte. No modo admin nada é guardado nem enviado.
 */
export class BatterySession extends Observable<SessionView> {
  constructor(
    private readonly sender: ResultSender,
    private readonly stores: () => { tab: KeyValueStore; device: KeyValueStore },
    private readonly retryDelays: readonly number[] = RETRY_DELAYS_MS,
  ) {
    super(EMPTY);
  }

  readonly getServerSnapshot = (): SessionView => EMPTY;

  /** Recupera a sessão depois de recarregar a página. */
  restore(): void {
    const { tab, device } = this.stores();
    const current = parse<Pick<SessionView, "participant" | "done">>(tab.getItem(PARTICIPANT_KEY));
    this.patch({ ...current, pending: parse<StoredResult[]>(device.getItem(PENDING_KEY)) ?? [], restored: true });
  }

  /** Informar de novo o participante atual mantém o progresso dele. */
  setParticipant(name: string): void {
    const participant = name.trim();
    if (participant === this.getSnapshot().participant) return;
    this.patch({ participant, done: [], confirmed: [] });
    this.saveParticipant();
  }

  async submit(result: ExperimentResult<TestId>): Promise<void> {
    const { participant, done, pending, confirmed } = this.getSnapshot();
    const stored: StoredResult = {
      ...result,
      id: crypto.randomUUID(),
      participant,
      finishedAt: new Date().toISOString(),
    };
    this.patch({
      done: [...new Set([...done, result.testId])],
      confirmed: confirmed.filter((testId) => testId !== result.testId),
    });
    this.saveParticipant();
    if (isAdmin(participant)) return;
    this.savePending([...pending, stored]);
    await this.sendPending();
  }

  /** Envia tudo o que ainda não chegou ao e-mail da pesquisa. */
  async sendPending(): Promise<void> {
    await Promise.all(this.getSnapshot().pending.map(({ id }) => this.send(id)));
  }

  async send(id: string): Promise<void> {
    const { pending, sending } = this.getSnapshot();
    const result = pending.find((item) => item.id === id);
    if (!result || sending.includes(id)) return;
    this.patch({ sending: [...sending, id] });
    const delivered = await this.deliver(result);
    const now = this.getSnapshot();
    this.patch({ sending: now.sending.filter((item) => item !== id) });
    if (!delivered) return;
    this.savePending(now.pending.filter((item) => item.id !== id));
    if (result.participant === now.participant) this.patch({ confirmed: [...now.confirmed, result.testId] });
  }

  private async deliver(result: StoredResult): Promise<boolean> {
    if (await this.sender.send(result)) return true;
    for (const delay of this.retryDelays) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (await this.sender.send(result)) return true;
    }
    return false;
  }

  private saveParticipant(): void {
    const { participant, done } = this.getSnapshot();
    this.stores().tab.setItem(PARTICIPANT_KEY, JSON.stringify({ participant, done }));
  }

  private savePending(pending: readonly StoredResult[]): void {
    this.patch({ pending });
    try {
      this.stores().device.setItem(PENDING_KEY, JSON.stringify(pending));
    } catch (error) {
      console.error("Não foi possível guardar o resultado neste navegador:", error);
    }
  }
}

function parse<T>(json: string | null): T | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}
