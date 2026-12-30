import type { Phase } from "@/core/blocks/block";
import { SpanAuditoryBlock, SpanVisualBlock, type Direction } from "@/core/blocks/span";
import type { Briefing, ExperimentDefinition, Step } from "@/core/experiment";
import { CATALOG } from "./catalog";
import { BEFORE_OFFICIAL_SECONDS, instructions } from "./instructions";
import * as sequences from "./stimuli/span";

/** Posições dos quadrados no tabuleiro, em % da largura e da altura. */
export const SQUARES = [
  { id: 1, x: 55, y: 15 },
  { id: 2, x: 15, y: 21 },
  { id: 3, x: 85, y: 21 },
  { id: 4, x: 38, y: 41 },
  { id: 5, x: 19, y: 57 },
  { id: 6, x: 69, y: 55 },
  { id: 7, x: 46, y: 77 },
  { id: 8, x: 10, y: 86 },
  { id: 9, x: 86, y: 84 },
] as const;

const notes = (verb: "vista" | "ouvida") => [
  "A sequência será reproduzida **uma única vez**.",
  `A sequência **não pode ser ${verb} novamente**.`,
  "Preste **muita** atenção!",
];

type Texts = Record<`${Direction}-${Phase}`, Pick<Briefing, "title" | "paragraphs" | "task" | "steps">>;

/** Direta e inversa, cada uma com treino e teste, na mesma ordem para as duas versões. */
function spanSteps(texts: Texts, verb: "vista" | "ouvida", block: (d: Direction, p: Phase) => Step): Step[] {
  return (["direct", "inverse"] as const).flatMap((direction) =>
    (["training", "official"] as const).flatMap((phase): Step[] => [
      {
        kind: "briefing",
        briefing: {
          ...instructions({ ...texts[`${direction}-${phase}`], notes: notes(verb) }),
          ...(phase === "official" && { waitSeconds: BEFORE_OFFICIAL_SECONDS }),
        },
      },
      block(direction, phase),
    ]),
  );
}

const TRAINING = { direct: sequences.TRAINING_DIRECT, inverse: sequences.TRAINING_INVERSE };

export const spanVisual: ExperimentDefinition<"span-visual"> = {
  id: "span-visual",
  title: CATALOG["span-visual"].title,
  startKeys: "space",
  csvColumns: CATALOG["span-visual"].csvColumns,
  assets: {},
  steps: spanSteps(
    {
      "direct-training": {
        title: "Span Visual: etapa direta",
        steps: [
          "Neste teste você verá 9 quadrados azuis dispostos na tela. Ao iniciar, alguns quadrados irão piscar na cor amarela, um de cada vez, em uma ordem.",
          "Assim que a sequência terminar, selecione com o mouse os quadrados que piscaram, **na mesma ordem** em que piscaram.",
          "Quando terminar, clique em “Próximo”. Se cometer um erro durante a seleção, clique em “Refazer” e tente novamente.",
        ],
      },
      "direct-official": {
        title: "Teste: etapa direta",
        paragraphs: ["Excelente! Agora que você já sabe como o teste funciona, vamos iniciar a avaliação oficial."],
        task: "Lembre-se da regra principal: selecione os quadrados usando o mouse **na exata mesma ordem** em que eles piscaram na tela.",
      },
      "inverse-training": {
        title: "Span Visual: etapa inversa",
        steps: [
          "Nesta próxima etapa você vai ver novas sequências nos quadrados piscando, assim como na parte anterior.",
          "No entanto, desta vez, sua tarefa será selecionar os quadrados na **ordem inversa (de trás para frente)** em que eles piscaram.",
          "Quando terminar, clique em “Próximo”. Se cometer um erro durante a seleção, clique em “Refazer” e tente novamente.",
        ],
      },
      "inverse-official": {
        title: "Teste: etapa inversa",
        paragraphs: ["Muito bem! Agora que você compreendeu a mecânica de inversão, vamos para o teste desta etapa."],
        task: "Lembre-se da regra principal: selecione os quadrados na **ordem inversa (de trás para frente)** em que eles piscaram.",
      },
    },
    "vista",
    (direction, phase) => ({
      kind: "block",
      phase,
      create: (context) =>
        new SpanVisualBlock(context, {
          direction,
          phase,
          sequences:
            phase === "training"
              ? TRAINING[direction]
              : direction === "direct"
                ? sequences.DIRECT
                : sequences.VISUAL_INVERSE,
        }),
    }),
  ),
};

const digitClip = (digit: number | string) => `digitos/masculina/${digit}.mp3`;

export const spanAuditory: ExperimentDefinition<"span-auditivo"> = {
  id: "span-auditivo",
  title: CATALOG["span-auditivo"].title,
  startKeys: "space",
  csvColumns: CATALOG["span-auditivo"].csvColumns,
  assets: { audio: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(digitClip) },
  steps: [
    {
      kind: "audio-check",
      config: {
        instruction: "Ouça o áudio e digite, no teclado, os **3 números** ditos.",
        mode: "type",
        target: ["1", "5", "7"],
        options: [],
        clipOf: digitClip,
        gapMs: 1000,
      },
    },
    ...spanSteps(
      {
        "direct-training": {
          title: "Span Auditivo: etapa direta",
          steps: [
            "Neste teste você vai ouvir uma sequência de números em áudio. Preste bastante atenção.",
            "Assim que a sequência terminar, **digite os números** que ouviu no teclado do computador, na **mesma ordem** em que foram falados.",
            "Quando terminar, clique em “Próximo”. Se cometer um erro durante a digitação, clique em “Refazer” e digite novamente a sequência.",
          ],
        },
        "direct-official": {
          title: "Teste: etapa direta",
          paragraphs: ["Excelente! Agora que você entendeu como o teste funciona, vamos para o teste."],
          task: "Lembre-se da regra principal: **digite os números na exata mesma ordem** em que os ouvir.",
        },
        "inverse-training": {
          title: "Span Auditivo: etapa inversa",
          steps: [
            "Nesta próxima etapa de treino você vai ouvir novas sequências de números, assim como na parte anterior.",
            "No entanto, desta vez, sua tarefa será digitar os números na **ordem inversa (de trás para frente)** em que foram falados.",
            "Quando terminar, clique em “Próximo”. Se cometer um erro durante a digitação, clique em “Refazer” e digite novamente a sequência.",
          ],
        },
        "inverse-official": {
          title: "Teste: etapa inversa",
          paragraphs: ["Muito bem! Agora que você dominou a inversão, vamos iniciar o teste desta etapa."],
          task: "Lembre-se da regra principal: digite os números na **ordem inversa (de trás para frente)** em que foram falados.",
        },
      },
      "ouvida",
      (direction, phase) => ({
        kind: "block",
        phase,
        create: (context) =>
          new SpanAuditoryBlock(
            context,
            {
              direction,
              phase,
              sequences:
                phase === "training"
                  ? TRAINING[direction]
                  : direction === "direct"
                    ? sequences.DIRECT
                    : sequences.AUDITORY_INVERSE,
            },
            digitClip,
          ),
      }),
    ),
  ],
};
