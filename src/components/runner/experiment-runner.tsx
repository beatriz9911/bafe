"use client";

import { useEffect } from "react";
import type { TestId } from "@/battery/catalog";
import type { ActiveStep, Experiment } from "@/core/experiment";
import type { SessionView } from "@/session/battery-session";
import { useObservable } from "../use-observable";
import { AudioCheckScreen } from "./audio-check-screen";
import { BlockScreen } from "./block-screen";
import { BriefingScreen } from "./briefing-screen";
import { FinishedScreen } from "./finished-screen";
import { PrimaryButton, Screen, SecondaryButton } from "./ui";

interface Props {
  experiment: Experiment<TestId>;
  session: SessionView;
  onOpen: (id: TestId) => void;
  onExit: () => void;
  onComplete: () => void;
}

export function ExperimentRunner({ experiment, session, onOpen, onExit, onComplete }: Props) {
  const view = useObservable(experiment);
  const { status } = view;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { key, code, repeat, timeStamp } = event;
      if (experiment.handleKey({ key, code, repeat, time: timeStamp })) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [experiment]);

  useEffect(() => {
    if (status !== "running") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  useEffect(() => {
    if (status === "discarded") onExit();
  }, [status, onExit]);

  function leave() {
    experiment.dispose();
    onExit();
  }

  switch (view.status) {
    case "loading":
      return (
        <Screen>
          <p className="text-2xl" role="status">
            Carregando o teste…
          </p>
        </Screen>
      );
    case "load-failed":
      return (
        <Screen>
          <div className="grid max-w-xl gap-6 text-center">
            <h1 className="text-3xl font-bold">Não foi possível carregar os sons e imagens do teste</h1>
            <p className="text-mist text-xl">Confira a conexão com a internet e tente de novo.</p>
            <div className="flex flex-wrap justify-center gap-4">
              <PrimaryButton onClick={() => void experiment.start()}>Tentar de novo</PrimaryButton>
              <SecondaryButton onClick={leave}>Voltar ao painel</SecondaryButton>
            </div>
          </div>
        </Screen>
      );
    case "discarded":
      return <Screen>{null}</Screen>;
    case "finished":
      return <FinishedScreen testId={experiment.definition.id} {...{ session, onOpen, onExit, onComplete }} />;
    case "running":
      return (
        <>
          <StepScreen key={view.stepIndex} step={view.step} experiment={experiment} onLeave={leave} />
          {view.step.kind !== "block" && experiment.canLeave && (
            <button
              type="button"
              onClick={leave}
              className="text-mist focus-visible:outline-glow fixed top-5 left-6 text-lg underline-offset-4 hover:underline"
            >
              ← Voltar ao painel
            </button>
          )}
        </>
      );
  }
}

function StepScreen(props: { step: ActiveStep; experiment: Experiment<TestId>; onLeave: () => void }) {
  const { step, experiment, onLeave } = props;
  const { startKeys } = experiment.definition;
  const advance = () => experiment.advance();
  switch (step.kind) {
    case "audio-check":
      return <AudioCheckScreen check={step.check} startKeys={startKeys} onContinue={advance} onLeave={onLeave} />;
    case "briefing":
      return (
        <BriefingScreen
          briefing={step.briefing}
          secondsLeft={step.secondsLeft}
          startKeys={startKeys}
          onContinue={advance}
        />
      );
    case "block":
      return <BlockScreen block={step.block} />;
  }
}
