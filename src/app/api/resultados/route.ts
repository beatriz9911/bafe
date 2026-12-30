import { CATALOG, TEST_IDS, type TestId } from "@/battery/catalog";
import { resultFileName, withBom } from "@/session/result-file";

const MAX_CSV_LENGTH = 100_000;
const MAX_PARTICIPANT_LENGTH = 120;

interface Submission {
  /** Identifica o resultado: repetir o envio não gera um segundo e-mail. */
  id: string;
  testId: TestId;
  participant: string;
  csv: string;
  aborted: boolean;
}

function parseSubmission(body: unknown): Submission | null {
  if (typeof body !== "object" || body === null) return null;
  const { id, testId, participant, csv, aborted } = body as Record<string, unknown>;
  if (typeof id !== "string" || !/^[\w-]{1,64}$/.test(id)) return null;
  if (!TEST_IDS.includes(testId as TestId)) return null;
  if (typeof participant !== "string" || !participant.trim() || participant.length > MAX_PARTICIPANT_LENGTH)
    return null;
  if (typeof csv !== "string" || csv.length > MAX_CSV_LENGTH) return null;
  if (!csv.startsWith(`${CATALOG[testId as TestId].csvColumns.join(";")}\n`)) return null;
  return { id, testId: testId as TestId, participant: participant.trim(), csv, aborted: aborted === true };
}

const HTML_ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);

export async function POST(request: Request) {
  const submission = parseSubmission(await request.json().catch(() => null));
  if (!submission) return Response.json({ error: "Dados inválidos." }, { status: 400 });

  const { RESEND_API_KEY, RESULTS_EMAIL_TO, RESULTS_EMAIL_FROM = "onboarding@resend.dev" } = process.env;
  if (!RESEND_API_KEY || !RESULTS_EMAIL_TO) {
    console.error("Defina RESEND_API_KEY e RESULTS_EMAIL_TO para enviar os resultados.");
    return Response.json({ error: "Envio de e-mail não configurado." }, { status: 503 });
  }

  const { id, testId, participant, csv, aborted } = submission;
  const { emailLabel } = CATALOG[testId];
  const name = participant.replace(/\s+/g, " ");
  const note = aborted ? "<p>O teste foi interrompido pelo avaliador antes do fim.</p>" : "";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": id,
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        from: `Pesquisa ${emailLabel} <${RESULTS_EMAIL_FROM}>`,
        to: [RESULTS_EMAIL_TO],
        subject: `Resultados do Experimento - ${name}`,
        html: `<p>Olá! Seguem em anexo os resultados de <strong>${escapeHtml(name)}</strong> no ${emailLabel}.</p>${note}`,
        attachments: [
          { filename: resultFileName(name, testId), content: Buffer.from(withBom(csv), "utf-8").toString("base64") },
        ],
      }),
    });
    if (response.ok) return Response.json({ success: true });
    console.error("Resend recusou o envio:", response.status, await response.text());
  } catch (error) {
    console.error("Falha ao contatar o Resend:", error);
  }
  return Response.json({ error: "O serviço de e-mail não aceitou o envio." }, { status: 502 });
}
