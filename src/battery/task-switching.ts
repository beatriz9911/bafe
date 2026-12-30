import type { Phase } from "@/core/blocks/block";
import {
  markSwitches,
  TaskSwitchingAuditoryBlock,
  TaskSwitchingVisualBlock,
  type Criterion,
  type FoodTrial,
  type SwitchingStage,
  type VoiceTrial,
} from "@/core/blocks/task-switching";
import type { Briefing, ExperimentDefinition, Step } from "@/core/experiment";
import { CATALOG } from "./catalog";
import { BEFORE_OFFICIAL_SECONDS, instructions } from "./instructions";
import * as auditory from "./stimuli/task-switching-auditory";
import * as visual from "./stimuli/task-switching-visual";

/** O que cada tecla responde. A quebra de linha separa as duas regras da etapa 3. */
export interface KeyMeanings {
  a: string;
  l: string;
}

const POSITIONING: Briefing = {
  title: "Preparação",
  paragraphs: ["Posicione os dedos indicadores sobre as teclas."],
  rules: [
    { marker: { type: "key", label: "A" }, title: "Mão esquerda" },
    { marker: { type: "key", label: "L" }, title: "Mão direita" },
  ],
  action: "Começar etapa de treino",
};

const keyRules = ({ a, l }: KeyMeanings): Briefing["rules"] => [
  { marker: { type: "key", label: "A" }, title: a },
  { marker: { type: "key", label: "L" }, title: l },
];

const notes = (errorSignal: string) => [
  "Responda da forma mais rápida e precisa que conseguir.",
  errorSignal,
  "Simplesmente corrija a sua resposta e continue o teste.",
];

/** Cada etapa: instruções, posição das mãos, treino, aviso e teste oficial. */
function stageSteps(
  instructions: Briefing,
  meanings: KeyMeanings,
  block: (phase: Phase) => Extract<Step, { kind: "block" }>["create"],
): Step[] {
  return [
    { kind: "briefing", briefing: instructions },
    { kind: "briefing", briefing: POSITIONING },
    { kind: "block", phase: "training", create: block("training") },
    {
      kind: "briefing",
      briefing: {
        title: "Treino concluído",
        paragraphs: ["Agora passamos para o teste. As regras são as mesmas do treino."],
        rules: keyRules(meanings),
        action: "Começar teste",
        waitSeconds: BEFORE_OFFICIAL_SECONDS,
      },
    },
    { kind: "block", phase: "official", create: block("official") },
  ];
}

export const VISUAL_MEANINGS: Record<SwitchingStage, KeyMeanings> = {
  1: { a: "Fria", l: "Quente" },
  2: { a: "Doce", l: "Salgada" },
  3: { a: "Fria ou\ndoce", l: "Quente ou\nsalgada" },
};

export const AUDITORY_MEANINGS: Record<SwitchingStage, KeyMeanings> = {
  1: { a: "Par", l: "Ímpar" },
  2: { a: "Menor que 5", l: "Maior que 5" },
  3: { a: "Par ou\nmenor que 5", l: "Ímpar ou\nmaior que 5" },
};

export const CUES: Record<Criterion, { symbol: string; label: string }> = {
  Temperatura: { symbol: "🌡️", label: "Temperatura" },
  Sabor: { symbol: "👄", label: "Sabor" },
};

function foodTrials(items: readonly (readonly [visual.FoodId, Criterion])[]): FoodTrial[] {
  const trials = items.map(([id, criterion]) => {
    const { word, flavor, temperature } = visual.FOODS[id];
    const left = criterion === "Temperatura" ? temperature === "Frio" : flavor === "Doce";
    return { word, criterion, image: foodImage(id), correctKey: left ? ("a" as const) : ("l" as const) };
  });
  return markSwitches(trials, (trial) => trial.criterion);
}

const foodImage = (id: string) => `/imagens/alimentos/${id}.jpg`;
const all = (criterion: Criterion, ids: readonly visual.FoodId[]) => foodTrials(ids.map((id) => [id, criterion]));

export const FOOD_TRIALS: Record<SwitchingStage, Record<Phase, FoodTrial[]>> = {
  1: {
    training: all("Temperatura", visual.TEMPERATURE_TRAINING),
    official: all("Temperatura", visual.TEMPERATURE_OFFICIAL),
  },
  2: { training: all("Sabor", visual.FLAVOR_TRAINING), official: all("Sabor", visual.FLAVOR_OFFICIAL) },
  3: { training: foodTrials(visual.MIXED_TRAINING), official: foodTrials(visual.MIXED_OFFICIAL) },
};

const visualBlock =
  (stage: SwitchingStage) => (phase: Phase) => (context: ConstructorParameters<typeof TaskSwitchingVisualBlock>[0]) =>
    new TaskSwitchingVisualBlock(context, stage, FOOD_TRIALS[stage][phase], phase);

const VISUAL_NOTES = notes("Se você errar, um X vermelho aparecerá.");

export const taskSwitchingVisual: ExperimentDefinition<"task-switching-visual"> = {
  id: "task-switching-visual",
  title: CATALOG["task-switching-visual"].title,
  startKeys: "a-l",
  csvColumns: CATALOG["task-switching-visual"].csvColumns,
  assets: { images: Object.keys(visual.FOODS).map(foodImage) },
  steps: [
    ...stageSteps(
      instructions({
        title: "Etapa 1: temperatura",
        paragraphs: [
          "Será apresentada uma série de imagens, uma de cada vez, no meio da tela. O desenho de um termômetro (🌡️) irá aparecer logo acima da imagem.",
        ],
        task: "Sua tarefa é decidir o mais rápido possível se a imagem representa uma comida **fria** ou **quente**.",
        rules: keyRules(VISUAL_MEANINGS[1]),
        notes: VISUAL_NOTES,
      }),
      VISUAL_MEANINGS[1],
      visualBlock(1),
    ),
    ...stageSteps(
      instructions({
        title: "Etapa 2: sabor",
        paragraphs: [
          "Agora, a regra mudou. Será apresentada uma série de imagens, uma de cada vez, no meio da tela. O desenho de uma boca (👄) irá aparecer logo acima da imagem.",
        ],
        task: "Sua tarefa é decidir o mais rápido possível se a imagem representa uma comida **doce** ou **salgada**.",
        rules: keyRules(VISUAL_MEANINGS[2]),
        notes: VISUAL_NOTES,
      }),
      VISUAL_MEANINGS[2],
      visualBlock(2),
    ),
    ...stageSteps(
      instructions({
        title: "Etapa 3: alternando tarefas",
        paragraphs: ["Agora, vamos combinar as duas tarefas. Preste atenção ao símbolo acima da imagem a cada rodada!"],
        task: "Se o símbolo for 🌡️, classifique pela **temperatura**. Se for 👄, classifique pelo **sabor**.",
        rules: keyRules(VISUAL_MEANINGS[3]),
        notes: VISUAL_NOTES,
      }),
      VISUAL_MEANINGS[3],
      visualBlock(3),
    ),
  ],
};

const ERROR_CLIP = "erro.mp3";
const voiceClip = (voice: string, digit: number | string) => `digitos/${voice}/${digit}.mp3`;

function voiceTrials(items: readonly auditory.SpokenDigit[]): VoiceTrial[] {
  const trials = items.map(({ digit, voice }) => {
    const left = voice === "masculina" ? digit % 2 === 0 : digit < 5;
    return { digit, voice, clip: voiceClip(voice, digit), correctKey: left ? ("a" as const) : ("l" as const) };
  });
  return markSwitches(trials, (trial) => trial.voice);
}

export const VOICE_TRIALS: Record<SwitchingStage, Record<Phase, VoiceTrial[]>> = {
  1: { training: voiceTrials(auditory.PARITY_TRAINING), official: voiceTrials(auditory.PARITY_OFFICIAL) },
  2: { training: voiceTrials(auditory.MAGNITUDE_TRAINING), official: voiceTrials(auditory.MAGNITUDE_OFFICIAL) },
  3: { training: voiceTrials(auditory.MIXED_TRAINING), official: voiceTrials(auditory.MIXED_OFFICIAL) },
};

const auditoryBlock =
  (stage: SwitchingStage) => (phase: Phase) => (context: ConstructorParameters<typeof TaskSwitchingAuditoryBlock>[0]) =>
    new TaskSwitchingAuditoryBlock(context, stage, VOICE_TRIALS[stage][phase], phase, ERROR_CLIP);

const AUDITORY_NOTES = notes("Se você errar, um sinal sonoro irá soar.");

export const taskSwitchingAuditory: ExperimentDefinition<"task-switching-auditivo"> = {
  id: "task-switching-auditivo",
  title: CATALOG["task-switching-auditivo"].title,
  startKeys: "a-l",
  csvColumns: CATALOG["task-switching-auditivo"].csvColumns,
  assets: {
    audio: [
      ERROR_CLIP,
      ...Object.values(VOICE_TRIALS).flatMap(({ training, official }) => [...training, ...official].map((t) => t.clip)),
    ],
  },
  steps: [
    {
      kind: "audio-check",
      config: {
        instruction: "Ouça o áudio e selecione os **3 números** ditos.",
        mode: "select",
        target: ["1", "7", "9"],
        options: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: String(n), label: String(n) })),
        clipOf: (digit) => voiceClip("masculina", digit),
        gapMs: 500,
      },
    },
    ...stageSteps(
      instructions({
        title: "Etapa 1: par ou ímpar",
        paragraphs: [
          "Para a primeira etapa do teste você escutará uma voz **masculina** falar uma série de números, um de cada vez.",
        ],
        task: "Sua tarefa é decidir o mais rápido possível se este número é **par** ou **ímpar**.",
        rules: keyRules(AUDITORY_MEANINGS[1]),
        notes: AUDITORY_NOTES,
      }),
      AUDITORY_MEANINGS[1],
      auditoryBlock(1),
    ),
    ...stageSteps(
      instructions({
        title: "Etapa 2: menor ou maior que 5",
        paragraphs: [
          "Para a próxima etapa do teste você escutará uma voz **feminina** falar uma série de números, um de cada vez.",
        ],
        task: "Sua tarefa é decidir se o número é **menor** ou **maior** que 5.",
        rules: keyRules(AUDITORY_MEANINGS[2]),
        notes: AUDITORY_NOTES,
      }),
      AUDITORY_MEANINGS[2],
      auditoryBlock(2),
    ),
    ...stageSteps(
      instructions({
        title: "Etapa 3: alternando tarefas",
        paragraphs: ["Agora vamos combinar as duas tarefas em uma."],
        task: "Voz **masculina**: classifique entre **par** ou **ímpar**. Voz **feminina**: classifique entre **menor** ou **maior** que 5.",
        rules: keyRules(AUDITORY_MEANINGS[3]),
        notes: AUDITORY_NOTES,
      }),
      AUDITORY_MEANINGS[3],
      auditoryBlock(3),
    ),
  ],
};
