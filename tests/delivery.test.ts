import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/resultados/route";
import { CATALOG, nextTest, TEST_IDS } from "@/battery/catalog";
import { BatterySession } from "@/session/battery-session";
import { resultFileName } from "@/session/result-file";

const csv = `${CATALOG["span-visual"].csvColumns.join(";")}\ndireta;2;3 8;3 8;sim`;
const result = { testId: "span-visual", csv, aborted: false } as const;
const submission = { ...result, id: "resultado-1" };

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe("próximo teste", () => {
  it("segue a ordem do painel, volta aos pulados e termina quando não resta nenhum", () => {
    expect(nextTest([])).toBe("go-nogo-visual");
    const order = TEST_IDS.map((_, i) => nextTest(TEST_IDS.slice(0, i)));
    expect(order).toEqual([
      "go-nogo-visual",
      "go-nogo-auditivo",
      "task-switching-visual",
      "task-switching-auditivo",
      "span-visual",
      "span-auditivo",
    ]);
    expect(nextTest(["span-visual"])).toBe("go-nogo-visual");
    expect(nextTest(TEST_IDS)).toBeNull();
  });
});

describe("sessão", () => {
  it("guarda o resultado quando o envio falha, sobrevive a recarregar e apaga após reenviar", async () => {
    const stores = { tab: memoryStore(), device: memoryStore() };
    const send = vi.fn().mockResolvedValue(false);
    const first = new BatterySession({ send }, () => stores, []);
    first.setParticipant("  Participante 01 ");
    await first.submit(result);
    expect(first.getSnapshot()).toMatchObject({ participant: "Participante 01", done: ["span-visual"], sending: [] });
    expect(first.getSnapshot().confirmed).toEqual([]);

    const reloaded = new BatterySession({ send }, () => stores, []);
    reloaded.restore();
    const { pending, done } = reloaded.getSnapshot();
    expect(done).toEqual(["span-visual"]);
    expect(pending).toMatchObject([{ participant: "Participante 01", csv }]);

    reloaded.setParticipant("Participante 01");
    expect(reloaded.getSnapshot().done).toEqual(["span-visual"]);
    reloaded.setParticipant("Participante 02");
    expect(reloaded.getSnapshot().done).toEqual([]);
    expect(reloaded.getSnapshot().pending).toHaveLength(1);

    send.mockResolvedValue(true);
    await reloaded.send(pending[0].id);
    expect(reloaded.getSnapshot().pending).toEqual([]);
    expect(stores.device.getItem("bateria:pendentes")).toBe("[]");
  });

  it("só marca como enviado depois da confirmação, e desmarca ao refazer o teste", async () => {
    const stores = { tab: memoryStore(), device: memoryStore() };
    const send = vi.fn().mockResolvedValue(true);
    const session = new BatterySession({ send }, () => stores, []);
    session.setParticipant("P1");
    const delivery = session.submit(result);
    expect(session.getSnapshot().confirmed).toEqual([]);
    await delivery;
    expect(session.getSnapshot().confirmed).toEqual(["span-visual"]);
    send.mockResolvedValue(false);
    await session.submit(result);
    expect(session.getSnapshot().confirmed).toEqual([]);
  });

  it("tenta de novo sozinho quando o envio falha", async () => {
    vi.useFakeTimers();
    try {
      const stores = { tab: memoryStore(), device: memoryStore() };
      const send = vi.fn().mockResolvedValue(true).mockResolvedValueOnce(false);
      const session = new BatterySession({ send }, () => stores, [2000, 6000]);
      session.setParticipant("P1");
      const delivery = session.submit(result);
      await vi.advanceTimersByTimeAsync(1999);
      expect(send).toHaveBeenCalledTimes(1);
      expect(session.getSnapshot().sending).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(1);
      await delivery;
      expect(send).toHaveBeenCalledTimes(2);
      expect(send.mock.calls[1][0].id).toBe(send.mock.calls[0][0].id);
      expect(session.getSnapshot()).toMatchObject({ pending: [], sending: [], confirmed: ["span-visual"] });
    } finally {
      vi.useRealTimers();
    }
  });

  it("envia também os resultados que tinham ficado para trás", async () => {
    const stores = { tab: memoryStore(), device: memoryStore() };
    const send = vi.fn().mockResolvedValue(false);
    const session = new BatterySession({ send }, () => stores, []);
    session.setParticipant("P1");
    await session.submit(result);
    session.setParticipant("P2");
    send.mockResolvedValue(true);
    await session.submit(result);
    expect(session.getSnapshot().pending).toEqual([]);
    expect(send.mock.calls.map(([sent]) => sent.participant)).toEqual(["P1", "P1", "P2"]);
  });
});

describe("modo admin", () => {
  it.each(["admin", " Admin ", "ADMIN"])("%j conclui o teste sem guardar nem enviar nada", async (id) => {
    const stores = { tab: memoryStore(), device: memoryStore() };
    const send = vi.fn().mockResolvedValue(true);
    const session = new BatterySession({ send }, () => stores, []);
    session.setParticipant(id);
    await session.submit(result);
    expect(session.getSnapshot()).toMatchObject({ done: ["span-visual"], pending: [], sending: [] });
    expect(send).not.toHaveBeenCalled();
    expect(stores.device.getItem("bateria:pendentes")).toBeNull();
  });

  it("não vale para IDs parecidos", async () => {
    const stores = { tab: memoryStore(), device: memoryStore() };
    const send = vi.fn().mockResolvedValue(true);
    const session = new BatterySession({ send }, () => stores, []);
    session.setParticipant("admin2");
    await session.submit(result);
    expect(send).toHaveBeenCalledOnce();
  });
});

describe("POST /api/resultados", () => {
  const fetchMock = vi.fn();
  const post = (body: unknown) =>
    POST(new Request("http://localhost/api/resultados", { method: "POST", body: JSON.stringify(body) }));

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock.mockReset().mockResolvedValue(new Response("{}")));
    vi.stubEnv("RESEND_API_KEY", "chave-de-teste");
    vi.stubEnv("RESULTS_EMAIL_TO", "pesquisa@example.com");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("envia o CSV em anexo e escapa o nome no corpo", async () => {
    const response = await post({ ...submission, participant: "<b>Ana</b>" });
    expect(response.status).toBe(200);
    const email = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(fetchMock.mock.calls[0][1].headers["Idempotency-Key"]).toBe("resultado-1");
    expect(email.from).toBe("Pesquisa Span VISUAL <onboarding@resend.dev>");
    expect(email.to).toEqual(["pesquisa@example.com"]);
    expect(email.html).toContain("&lt;b&gt;Ana&lt;/b&gt;");
    expect(Buffer.from(email.attachments[0].content, "base64").toString("utf-8")).toBe(`\uFEFF${csv}`);
  });

  it.each([
    ["teste desconhecido", { ...submission, testId: "outro", participant: "Ana" }],
    ["sem participante", { ...submission, participant: " " }],
    ["cabeçalho de outro teste", { ...submission, testId: "span-auditivo", participant: "Ana" }],
    ["sem identificador", { ...submission, id: undefined, participant: "Ana" }],
    ["corpo vazio", null],
  ])("recusa %s", async (_, body) => {
    expect((await post(body)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("não confirma quando falta configuração ou o Resend recusa", async () => {
    fetchMock.mockResolvedValue(new Response("não", { status: 422 }));
    expect((await post({ ...submission, participant: "Ana" })).status).toBe(502);
    vi.stubEnv("RESEND_API_KEY", "");
    expect((await post({ ...submission, participant: "Ana" })).status).toBe(503);
  });

  it("gera nome de arquivo seguro e único por teste", () => {
    expect(resultFileName("../João da Silva", "span-visual")).toBe("resultados-João-da-Silva-span-visual.csv");
  });
});
