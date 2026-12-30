import { GoNoGoAuditoryBlock, GoNoGoVisualBlock, type GoNoGoTiming } from "@/core/blocks/go-nogo";
import type { Briefing, ExperimentDefinition, Step } from "@/core/experiment";
import { CATALOG } from "./catalog";
import { BEFORE_OFFICIAL_SECONDS, instructions } from "./instructions";
import * as auditory from "./stimuli/go-nogo-auditory";
import * as visual from "./stimuli/go-nogo-visual";

/**
 * O protocolo aceita respostas até o próximo estímulo (2000 ms), mas o site
 * original só registrava as dadas em 500 ms. Mantido em 500 para não misturar
 * dados coletados com critérios diferentes; para mudar, altere `responseWindowMs`.
 */
const VISUAL_TIMING: GoNoGoTiming = { leadInMs: 1500, stimulusMs: 500, responseWindowMs: 500, cycleMs: 2000 };

/** Palavra de 500 ms + 1000 ms de silêncio; a resposta vale durante todo o intervalo. */
const AUDITORY_TIMING: GoNoGoTiming = { leadInMs: 2000, stimulusMs: 500, responseWindowMs: 1500, cycleMs: 1500 };

const NOTES = [
  "**Atenção:** mantenha o foco durante todo o teste.",
  "**Sem pausas:** não é possível interromper o teste.",
  "**Posição:** mantenha o dedo sobre a barra de espaço.",
];

const AFTER_TRAINING: Briefing = {
  title: "Treino finalizado",
  paragraphs: ["Prepare-se para a etapa de teste."],
  action: "Começar teste",
  waitSeconds: BEFORE_OFFICIAL_SECONDS,
};

const visualBlock = (phase: "training" | "official"): Step => ({
  kind: "block",
  phase,
  create: (context) =>
    new GoNoGoVisualBlock(context, phase === "training" ? visual.TRAINING : visual.OFFICIAL, VISUAL_TIMING),
});

export const goNoGoVisual: ExperimentDefinition<"go-nogo-visual"> = {
  id: "go-nogo-visual",
  title: CATALOG["go-nogo-visual"].title,
  startKeys: "space",
  csvColumns: CATALOG["go-nogo-visual"].csvColumns,
  assets: {},
  steps: [
    {
      kind: "briefing",
      briefing: instructions({
        title: "Go / No-Go Visual",
        paragraphs: ["Durante o teste você verá um círculo aparecer no centro da tela em duas cores diferentes."],
        rules: [
          {
            marker: { type: "swatch", color: "go" },
            title: "Círculo azul",
            text: "Pressione a **barra de espaço** o mais rápido possível.",
          },
          {
            marker: { type: "swatch", color: "nogo" },
            title: "Círculo laranja",
            text: "**Não** pressione nenhum botão. Aguarde ele sumir.",
          },
        ],
        notes: NOTES,
      }),
    },
    visualBlock("training"),
    { kind: "briefing", briefing: AFTER_TRAINING },
    visualBlock("official"),
  ],
};

const wordClip = (word: string) => `palavras/${word}.wav`;
const CHECK_TARGET = ["sim", "pe", "dor"];
const CHECK_OPTIONS = [
  { value: "sim", label: "Sim" },
  { value: "nos", label: "Nós" },
  { value: "rei", label: "Rei" },
  { value: "pe", label: "Pé" },
  { value: "chao", label: "Chão" },
  { value: "faz", label: "Faz" },
  { value: "luz", label: "Luz" },
  { value: "dor", label: "Dor" },
  { value: "pao", label: "Pão" },
  { value: "cor", label: "Cor" },
];

const auditoryBlock = (phase: "training" | "official"): Step => ({
  kind: "block",
  phase,
  create: (context) =>
    new GoNoGoAuditoryBlock(
      context,
      phase === "training" ? auditory.TRAINING : auditory.OFFICIAL,
      auditory.NO_GO_WORD,
      wordClip,
      AUDITORY_TIMING,
    ),
});

export const goNoGoAuditory: ExperimentDefinition<"go-nogo-auditivo"> = {
  id: "go-nogo-auditivo",
  title: CATALOG["go-nogo-auditivo"].title,
  startKeys: "space",
  csvColumns: CATALOG["go-nogo-auditivo"].csvColumns,
  assets: { audio: [...auditory.TRAINING, ...auditory.OFFICIAL, ...CHECK_TARGET].map(wordClip) },
  steps: [
    {
      kind: "audio-check",
      config: {
        instruction: "Ouça o áudio e selecione as **3 palavras** ditas.",
        mode: "select",
        target: CHECK_TARGET,
        options: CHECK_OPTIONS,
        clipOf: wordClip,
        gapMs: 1000,
      },
    },
    {
      kind: "briefing",
      briefing: instructions({
        title: "Go / No-Go Auditivo",
        paragraphs: ["Neste teste você vai ouvir uma sequência de palavras em áudio. Preste bastante atenção."],
        rules: [
          {
            marker: { type: "swatch", color: "go" },
            title: "Qualquer palavra",
            text: "Pressione a **barra de espaço** o mais rápido possível.",
          },
          {
            marker: { type: "swatch", color: "nogo" },
            title: "Apenas a palavra “SIM”",
            text: "Você **não** deve pressionar nenhum botão.",
          },
        ],
        notes: NOTES,
      }),
    },
    auditoryBlock("training"),
    { kind: "briefing", briefing: AFTER_TRAINING },
    auditoryBlock("official"),
  ],
};
