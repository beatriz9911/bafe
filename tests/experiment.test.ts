import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CATALOG, TEST_IDS, type TestId } from "@/battery/catalog";
import { DEFINITIONS } from "@/battery/definitions";
import { instructions } from "@/battery/instructions";
import { VOICE_TRIALS } from "@/battery/task-switching";
import { GoNoGoAuditoryBlock, GoNoGoVisualBlock } from "@/core/blocks/go-nogo";
import { SpanAuditoryBlock, SpanVisualBlock } from "@/core/blocks/span";
import { TaskSwitchingAuditoryBlock, TaskSwitchingVisualBlock } from "@/core/blocks/task-switching";
import { Experiment, type ExperimentDefinition, type ExperimentResult } from "@/core/experiment";
import { FakeAudio, parseCsv, press, wait } from "./helpers";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

async function open(id: TestId, options: { skipWaits?: boolean } = {}) {
  const definition: ExperimentDefinition<TestId> = DEFINITIONS[id];
  const experiment = new Experiment(definition, { audio: new FakeAudio(), loadImages: async () => {}, ...options });
  const results: ExperimentResult<TestId>[] = [];
  experiment.onFinish = (result) => results.push(result);
  await experiment.start();
  return { experiment, results };
}

/** Faz uma ação plausível na tela atual, como faria um participante que acerta tudo. */
function act(experiment: Experiment<TestId>, flashes: number[]) {
  const view = experiment.getSnapshot();
  if (view.status !== "running") return;
  const { step } = view;
  if (step.kind === "audio-check") {
    const { check } = step;
    const state = check.getSnapshot();
    if (state.status === "passed") experiment.advance();
    else if (!state.played) check.play();
    else if (check.canVerify) check.verify();
    else if (check.config.mode === "type") check.config.target.forEach((n) => experiment.handleKey(press(n)));
    else check.config.target.forEach((value) => check.toggle(value));
    return;
  }
  if (step.kind === "briefing") {
    experiment.handleKey(press(experiment.definition.startKeys === "space" ? " " : "a"));
    return;
  }
  const { block } = step;
  if (block instanceof GoNoGoVisualBlock) {
    if (block.getSnapshot().stimulus === "go") experiment.handleKey(press(" "));
  } else if (block instanceof SpanVisualBlock) {
    const { stage, flashing } = block.getSnapshot();
    if (stage === "preparing") flashes.length = 0;
    if (flashing && flashing !== flashes.at(-1)) flashes.push(flashing);
    if (stage === "answering") {
      const inverse = view.stepIndex > 3;
      (inverse ? [...flashes].reverse() : flashes).forEach((square) => block.select(square));
      block.submit();
    }
  } else if (block instanceof TaskSwitchingVisualBlock) {
    const { trials, trialIndex } = block.getSnapshot();
    experiment.handleKey(press(trials[trialIndex].correctKey));
  } else if (block instanceof TaskSwitchingAuditoryBlock) {
    const { stage, trialIndex } = block.getSnapshot();
    const phase = experiment.canLeave || view.stepIndex % 5 === 3 ? "training" : "official";
    experiment.handleKey(press(VOICE_TRIALS[stage][phase][trialIndex].correctKey));
  } else if (block instanceof SpanAuditoryBlock) {
    if (block.getSnapshot().stage === "answering") experiment.handleKey(press(" "));
  } else if (block instanceof GoNoGoAuditoryBlock) {
    experiment.handleKey(press(" "));
  }
}

function complete(experiment: Experiment<TestId>) {
  const flashes: number[] = [];
  for (let i = 0; i < 20_000 && experiment.getSnapshot().status === "running"; i++) {
    act(experiment, flashes);
    wait(100);
  }
  expect(experiment.getSnapshot().status).toBe("finished");
}

describe("percurso completo", () => {
  it.each([
    ["go-nogo-visual", 200],
    ["go-nogo-auditivo", 200],
    ["span-visual", 32],
    ["task-switching-visual", 160],
    ["task-switching-auditivo", 160],
  ] as const)("%s entrega %i linhas oficiais, sem as de treino", async (id, rows) => {
    const { experiment, results } = await open(id);
    complete(experiment);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ testId: id, aborted: false });
    const [header, ...lines] = results[0].csv.split("\n");
    expect(header).toBe(CATALOG[id].csvColumns.join(";"));
    expect(lines).toHaveLength(rows);
  });

  it("numera as linhas e marca erros zero para quem acerta tudo", async () => {
    const { experiment, results } = await open("task-switching-visual");
    complete(experiment);
    const rows = parseCsv(results[0].csv);
    expect(rows.map((row) => row.indice_trial)).toEqual(rows.map((_, i) => String(i + 1)));
    expect(rows.every((row) => row.numero_erros === "0")).toBe(true);
    expect(rows.filter((row) => row.eh_troca === "sim")).toHaveLength(40);
  });

  it("span visual sem erros chega a 9 nas duas etapas", async () => {
    const { experiment, results } = await open("span-visual");
    complete(experiment);
    const rows = parseCsv(results[0].csv);
    expect(rows.every((row) => row.acertou === "sim")).toBe(true);
    expect(rows.at(-1)).toMatchObject({ etapa: "inversa", span: "9" });
  });
});

function skipReading(experiment: Experiment<TestId>) {
  const view = experiment.getSnapshot();
  if (view.status === "running" && view.step.kind === "briefing") wait(view.step.secondsLeft * 1000);
}

describe("tempo de leitura", () => {
  it("todo botão “Estou pronto” espera de 5 a 20 s, mais tempo para textos maiores", () => {
    const briefings = TEST_IDS.flatMap((id) => DEFINITIONS[id].steps)
      .flatMap((step) => (step.kind === "briefing" ? [step.briefing] : []))
      .filter((briefing) => briefing.action === "Estou pronto");
    expect(briefings).toHaveLength(16);
    for (const { waitSeconds } of briefings) {
      expect(waitSeconds).toBeGreaterThanOrEqual(5);
      expect(waitSeconds).toBeLessThanOrEqual(20);
    }
    expect(instructions({ title: "Oi" }).waitSeconds).toBe(5);
    expect(instructions({ title: "", paragraphs: ["palavra ".repeat(40)] }).waitSeconds).toBe(10);
  });

  it.each(TEST_IDS)("%s: espera 5 s entre o treino e o teste oficial", (id) => {
    const { steps } = DEFINITIONS[id];
    const officials = steps.flatMap((step, i) => (step.kind === "block" && step.phase === "official" ? [i] : []));
    expect(officials.length).toBeGreaterThan(0);
    for (const i of officials) {
      expect(steps[i - 2]).toMatchObject({ kind: "block", phase: "training" });
      expect(steps[i - 1]).toMatchObject({ kind: "briefing", briefing: { waitSeconds: 5 } });
    }
  });

  it("no modo admin os botões já aparecem liberados, inclusive antes do teste oficial", async () => {
    const { experiment } = await open("go-nogo-visual", { skipWaits: true });
    expect(experiment.getSnapshot()).toMatchObject({ stepIndex: 0, step: { secondsLeft: 0 } });
    experiment.advance();
    wait(1500 + 20 * 2000);
    expect(experiment.getSnapshot()).toMatchObject({ stepIndex: 2, step: { kind: "briefing", secondsLeft: 0 } });
    experiment.advance();
    expect(experiment.getSnapshot()).toMatchObject({ stepIndex: 3, step: { kind: "block" } });
  });

  it("nem o botão nem o teclado avançam antes do fim da contagem", async () => {
    const { experiment } = await open("go-nogo-visual");
    const view = experiment.getSnapshot();
    if (view.status !== "running" || view.step.kind !== "briefing") throw new Error("esperava as instruções");
    wait(view.step.secondsLeft * 1000 - 1);
    experiment.handleKey(press(" "));
    experiment.advance();
    expect(experiment.getSnapshot()).toMatchObject({ stepIndex: 0, step: { secondsLeft: 1 } });
    wait(1);
    experiment.handleKey(press(" "));
    expect(experiment.getSnapshot()).toMatchObject({ stepIndex: 1 });
  });
});

describe("controle do avaliador", () => {
  const typeAbortCode = (experiment: Experiment<TestId>) =>
    [..."0001"].forEach((key) => experiment.handleKey(press(key)));

  it.each(TEST_IDS)("%s: 0001 no treino descarta sem enviar", async (id) => {
    const { experiment, results } = await open(id);
    typeAbortCode(experiment);
    expect(experiment.getSnapshot().status).toBe("discarded");
    expect(results).toEqual([]);
  });

  it("0001 no teste oficial envia só o que já foi respondido", async () => {
    const { experiment, results } = await open("go-nogo-visual");
    skipReading(experiment);
    experiment.handleKey(press(" "));
    wait(1500 + 20 * 2000);
    expect(experiment.getSnapshot()).toMatchObject({ step: { kind: "briefing", secondsLeft: 5 } });
    experiment.handleKey(press(" "));
    expect(experiment.canLeave).toBe(true);
    wait(5000);
    experiment.handleKey(press(" "));
    expect(experiment.canLeave).toBe(false);
    wait(1500 + 2 * 2000 + 100);
    typeAbortCode(experiment);
    expect(results[0].aborted).toBe(true);
    expect(results[0].csv.split("\n")).toHaveLength(3);
    wait(60_000);
    expect(results).toHaveLength(1);
  });

  it("teste de áudio mostra um número por vez, que some com o próximo ou após 1 s", async () => {
    const { experiment } = await open("span-auditivo");
    const view = experiment.getSnapshot();
    if (view.status !== "running" || view.step.kind !== "audio-check") throw new Error("esperava o teste de áudio");
    const { check } = view.step;
    check.play();
    wait(5000);
    experiment.handleKey(press("1"));
    wait(600);
    experiment.handleKey(press("5"));
    expect(check.getSnapshot().lastTyped).toBe("5");
    wait(999);
    expect(check.getSnapshot().lastTyped).toBe("5");
    wait(1);
    expect(check.getSnapshot()).toMatchObject({ lastTyped: null, answer: ["1", "5"] });
    check.reset();
    ["1", "5", "7"].forEach((key) => experiment.handleKey(press(key)));
    check.verify();
    expect(check.getSnapshot().status).toBe("passed");
  });

  it("5 erros na verificação de áudio bloqueiam o teste", async () => {
    const { experiment } = await open("span-auditivo");
    const view = experiment.getSnapshot();
    if (view.status !== "running" || view.step.kind !== "audio-check") throw new Error("esperava o teste de áudio");
    const { check } = view.step;
    check.play();
    wait(5000);
    for (let i = 0; i < 5; i++) {
      expect(check.getSnapshot().status).not.toBe("blocked");
      ["9", "9", "9"].forEach((key) => experiment.handleKey(press(key)));
      check.verify();
    }
    expect(check.getSnapshot().status).toBe("blocked");
    experiment.advance();
    expect(experiment.getSnapshot()).toMatchObject({ stepIndex: 0 });
  });
});
