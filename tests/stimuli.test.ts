import { describe, expect, it } from "vitest";
import * as goNoGoAuditory from "@/battery/stimuli/go-nogo-auditory";
import * as goNoGoVisual from "@/battery/stimuli/go-nogo-visual";
import * as span from "@/battery/stimuli/span";
import { FOODS, type FoodId } from "@/battery/stimuli/task-switching-visual";
import { FOOD_TRIALS, VOICE_TRIALS } from "@/battery/task-switching";
import { expectedAnswer } from "@/core/blocks/span";
import legacy from "./fixtures/legacy-stimuli.json";
import protocol from "./fixtures/protocol-task-switching-visual.json";

/** `legacy-stimuli.json` foi extraído do código dos seis sites originais. */
describe("estímulos idênticos aos dos sites originais", () => {
  it("Go/No-Go", () => {
    expect(goNoGoVisual.TRAINING).toEqual(legacy.goNoGoVisual.training);
    expect(goNoGoVisual.OFFICIAL).toEqual(legacy.goNoGoVisual.official);
    expect(goNoGoAuditory.TRAINING).toEqual(legacy.goNoGoAuditory.training);
    expect(goNoGoAuditory.OFFICIAL).toEqual(legacy.goNoGoAuditory.official);
  });

  it("Span visual (o original guardava a resposta esperada)", () => {
    const { trainingDirect, trainingInverse, direct, inverse } = legacy.spanVisual;
    expect(span.TRAINING_DIRECT).toEqual(trainingDirect);
    expect(span.DIRECT).toEqual(direct);
    expect(span.TRAINING_INVERSE.map((s) => expectedAnswer(s, "inverse"))).toEqual(trainingInverse);
    expect(span.VISUAL_INVERSE.map((s) => expectedAnswer(s, "inverse"))).toEqual(inverse);
  });

  it("Span auditivo", () => {
    const cases = [
      [span.TRAINING_DIRECT, "direct", legacy.spanAuditory.trainingDirect],
      [span.DIRECT, "direct", legacy.spanAuditory.direct],
      [span.TRAINING_INVERSE, "inverse", legacy.spanAuditory.trainingInverse],
      [span.AUDITORY_INVERSE, "inverse", legacy.spanAuditory.inverse],
    ] as const;
    for (const [sequences, direction, original] of cases) {
      expect(sequences.map((sequence) => ({ sequence, correct: expectedAnswer(sequence, direction) }))).toEqual(
        original,
      );
    }
  });

  it("Task Switching visual, com teclas corretas e trocas nos treinos (as etapas oficiais seguem o protocolo, abaixo)", () => {
    const old = legacy.taskSwitchingVisual;
    const foods = new Map(old.foods.map((food) => [food.word, food]));
    const key = (word: string, criterion: string) => {
      const food = foods.get(word)!;
      return (criterion === "Temperatura" ? food.temperature === "Frio" : food.flavor === "Doce") ? "a" : "l";
    };
    const direct = (words: string[], criterion: string) =>
      words.map((word) => ({ word, criterion, isSwitch: false, correctKey: key(word, criterion) }));
    const mixed = (items: typeof old.training3) => items.map((t) => ({ ...t, correctKey: key(t.word, t.criterion) }));

    expect(FOOD_TRIALS[1].training).toMatchObject(direct(old.training1, "Temperatura"));
    expect(FOOD_TRIALS[2].training).toMatchObject(direct(old.training2, "Sabor"));
    expect(FOOD_TRIALS[3].training).toMatchObject(mixed(old.training3));
  });

  it("Task Switching auditivo, com teclas corretas e trocas", () => {
    const { training, official } = legacy.taskSwitchingAuditory;
    for (const stage of [1, 2, 3] as const) {
      const simplify = (trials: { num: number; voice: string }[]) => trials.map((t) => [t.num, t.voice]);
      const now = VOICE_TRIALS[stage];
      expect(now.training.map((t) => [t.digit, t.voice])).toEqual(simplify(training[`STAGE_${stage}`]));
      expect(now.official.map((t) => [t.digit, t.voice])).toEqual(simplify(official[`STAGE_${stage}`]));
      expect(now.official.map((t) => t.isSwitch)).toEqual(official[`STAGE_${stage}`].map((t) => t.isSwitch));
      for (const { voice, digit, correctKey } of now.official) {
        const left = voice === "masculina" ? digit % 2 === 0 : digit < 5;
        expect(correctKey).toBe(left ? "a" : "l");
      }
    }
  });
});

/** `protocol-task-switching-visual.json` contém a ordem definida pelo protocolo da pesquisa. */
describe("Task Switching visual conforme o protocolo", () => {
  /** O protocolo repete um alimento em seguida uma vez por etapa; o teste troca esse item com o vizinho. */
  const swapped = <T>(items: T[], position: number) =>
    items.with(position - 1, items[position]).with(position, items[position - 1]);
  const official = (stage: 1 | 2 | 3) => FOOD_TRIALS[stage].official;

  it.each([
    [1, "Temperatura", protocol.official1, 7],
    [2, "Sabor", protocol.official2, 8],
  ] as const)("etapa %i na ordem do protocolo", (stage, criterion, ids, position) => {
    const items = ids.map((id) => [FOODS[id as FoodId].word, criterion]);
    expect(official(stage).map((t) => [t.word, t.criterion])).toEqual(swapped(items, position));
  });

  it("etapa 3 na ordem do protocolo, com 40 trocas de critério", () => {
    const items = protocol.official3.map(([id, criterion]) => [FOODS[id as FoodId].word, criterion]);
    expect(official(3).map((t) => [t.word, t.criterion])).toEqual(swapped(items, 56));
    expect(official(3).filter((t) => t.isSwitch)).toHaveLength(40);
  });

  it("tecla correta segue a categoria do alimento", () => {
    const foods = Object.values(FOODS);
    for (const { word, criterion, correctKey } of [...official(1), ...official(2), ...official(3)]) {
      const food = foods.find((f) => f.word === word)!;
      const left = criterion === "Temperatura" ? food.temperature === "Frio" : food.flavor === "Doce";
      expect(correctKey).toBe(left ? "a" : "l");
    }
  });

  it.each([
    [1, 2],
    [2, 2],
    [3, 4],
  ] as const)("etapa %i mostra cada alimento %i vezes, nunca o mesmo item em seguida", (stage, times) => {
    const trials = official(stage);
    for (const { word } of Object.values(FOODS)) {
      expect(trials.filter((t) => t.word === word)).toHaveLength(times);
    }
    trials.slice(1).forEach((trial, i) => {
      expect([trial.word, trial.criterion]).not.toEqual([trials[i].word, trials[i].criterion]);
    });
  });
});
