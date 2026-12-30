import { CATALOG, nextTest, type TestId } from "@/battery/catalog";
import { isAdmin } from "@/session/admin";
import type { SessionView } from "@/session/battery-session";
import { downloadResult } from "../download-result";
import { session as service } from "../services";
import { SuccessBadge } from "../celebration/success-badge";
import { PrimaryButton, Screen, ScreenTitle, SecondaryButton } from "./ui";

interface Props {
  testId: TestId;
  session: SessionView;
  onOpen: (id: TestId) => void;
  onExit: () => void;
  /** Encerra a bateria, quando não falta nenhum teste. */
  onComplete: () => void;
}

export function FinishedScreen({ testId, session, onOpen, onExit, onComplete }: Props) {
  const next = nextTest(session.done);
  const admin = isAdmin(session.participant);
  const result = session.pending.findLast((item) => item.testId === testId && item.participant === session.participant);
  const sending = result !== undefined && session.sending.includes(result.id);

  return (
    <Screen>
      <div className="grid w-full max-w-3xl justify-items-center gap-8 text-center">
        <SuccessBadge delay={150} count={150} power={1150} />
        <ScreenTitle>Teste finalizado.</ScreenTitle>
        <p role="status" className="text-xl">
          {admin && "Modo admin: os resultados não são enviados nem guardados."}
          {!admin &&
            !result &&
            (session.confirmed.includes(testId) ? "Resultados enviados." : "Processando resultados…")}
          {sending && "Enviando resultados…"}
          {result && !sending && (
            <>
              <strong className="text-alert">Os resultados ainda não foram enviados.</strong> Avise o avaliador. Eles
              estão guardados neste computador, e o envio será repetido automaticamente.
            </>
          )}
        </p>
        <div className="grid justify-items-center gap-5">
          {next ? (
            <PrimaryButton large onClick={() => onOpen(next)}>
              Próximo: <span className="inline-block">{CATALOG[next].title}</span>
            </PrimaryButton>
          ) : (
            <PrimaryButton large onClick={onComplete}>
              Finalizar
            </PrimaryButton>
          )}
          <div className="flex flex-wrap justify-center gap-4">
            {next && <SecondaryButton onClick={onExit}>Voltar ao painel</SecondaryButton>}
            {result && !sending && (
              <>
                <SecondaryButton onClick={() => void service.send(result.id)}>Reenviar</SecondaryButton>
                <SecondaryButton onClick={() => downloadResult(result)}>Baixar CSV</SecondaryButton>
              </>
            )}
          </div>
        </div>
      </div>
    </Screen>
  );
}
