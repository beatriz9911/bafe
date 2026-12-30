"use client";

import { useEffect, useState } from "react";
import type { TestId } from "@/battery/catalog";
import type { Experiment } from "@/core/experiment";
import { ThanksDialog } from "./celebration/thanks-dialog";
import { Panel } from "./panel/panel";
import { ExperimentRunner } from "./runner/experiment-runner";
import { createExperiment, session } from "./services";
import { useObservable } from "./use-observable";

export function BatteryApp() {
  const view = useObservable(session, session.getServerSnapshot);
  const [experiment, setExperiment] = useState<Experiment<TestId> | null>(null);
  const [thanking, setThanking] = useState(false);

  useEffect(() => {
    const sendPending = () => void session.sendPending();
    session.restore();
    sendPending();
    window.addEventListener("online", sendPending);
    return () => window.removeEventListener("online", sendPending);
  }, []);

  function open(id: TestId) {
    const next = createExperiment(id);
    setExperiment(next);
    void next.start();
  }

  function complete() {
    setExperiment(null);
    setThanking(true);
  }

  if (experiment) {
    return (
      <ExperimentRunner
        experiment={experiment}
        session={view}
        onOpen={open}
        onExit={() => setExperiment(null)}
        onComplete={complete}
      />
    );
  }
  return (
    <>
      <Panel session={view} onOpen={open} />
      {thanking && <ThanksDialog onClose={() => setThanking(false)} />}
    </>
  );
}
