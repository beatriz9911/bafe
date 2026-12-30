"use client";

import { useCallback, useState } from "react";
import { nextTest, TEST_IDS, type TestId } from "@/battery/catalog";
import { isAdmin } from "@/session/admin";
import type { SessionView } from "@/session/battery-session";
import { WelcomeDialog } from "../celebration/welcome-dialog";
import { ParticipantDialog } from "./participant-dialog";
import { ParticipantSummary } from "./participant-summary";
import { PendingResults } from "./pending-results";
import { TestTile, type TileStatus } from "./test-tile";

export function Panel({ session, onOpen }: { session: SessionView; onOpen: (id: TestId) => void }) {
  const [changing, setChanging] = useState(false);
  const [welcoming, setWelcoming] = useState(false);
  const endWelcome = useCallback(() => setWelcoming(false), []);
  const { participant, done, restored } = session;
  const next = nextTest(done);
  const admin = isAdmin(participant);

  function statusOf(id: TestId): TileStatus {
    if (done.includes(id)) return "done";
    if (admin) return "open";
    return id === next ? "next" : "locked";
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-8 px-5 py-10">
      <header className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
        <h1 className="text-2xl font-bold tracking-tight">Bateria de testes cognitivos</h1>
        {participant && <ParticipantSummary id={participant} done={done.length} onChange={() => setChanging(true)} />}
      </header>

      <PendingResults session={session} />

      <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TEST_IDS.map((id, i) => (
          <li key={id} className="grid">
            <TestTile id={id} position={i + 1} status={statusOf(id)} onOpen={() => onOpen(id)} />
          </li>
        ))}
      </ol>

      {restored && (changing || !participant) && (
        <ParticipantDialog
          current={participant}
          onClose={() => setChanging(false)}
          onIdentified={() => setWelcoming(true)}
        />
      )}
      {welcoming && <WelcomeDialog onDone={endWelcome} />}
    </main>
  );
}
