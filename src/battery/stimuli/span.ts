/**
 * Sequências na ordem em que são APRESENTADAS. A resposta da etapa inversa é
 * calculada (`expectedAnswer`), por isso não aparece aqui.
 */
type Sequences = readonly (readonly number[])[];

export const TRAINING_DIRECT: Sequences = [
  [8, 3],
  [5, 9],
];

export const TRAINING_INVERSE: Sequences = [
  [4, 9],
  [5, 2],
];

/** Etapa direta: a mesma nas versões visual e auditiva. */
export const DIRECT: Sequences = [
  [3, 8],
  [5, 1],
  [6, 2, 9],
  [4, 7, 1],
  [1, 5, 4, 7],
  [8, 2, 3, 6],
  [9, 3, 1, 4, 8],
  [7, 2, 5, 1, 6],
  [2, 6, 8, 5, 9, 1],
  [4, 8, 3, 7, 1, 2],
  [5, 9, 2, 7, 6, 3, 4],
  [1, 6, 8, 3, 5, 9, 7],
  [6, 4, 8, 1, 3, 7, 2, 5],
  [3, 9, 8, 2, 4, 6, 7, 1],
  [7, 1, 5, 6, 3, 8, 2, 9, 4],
  [6, 2, 9, 4, 1, 7, 8, 5, 3],
];

export const VISUAL_INVERSE: Sequences = [
  [2, 5],
  [1, 9],
  [3, 2, 7],
  [8, 4, 1],
  [9, 2, 5, 8],
  [1, 3, 7, 4],
  [7, 2, 8, 3, 6],
  [6, 4, 9, 1, 5],
  [4, 2, 6, 8, 5, 1],
  [2, 8, 4, 7, 3, 9],
  [4, 5, 9, 2, 7, 6, 3],
  [1, 6, 8, 3, 5, 9, 7],
  [6, 4, 8, 1, 3, 7, 2, 5],
  [3, 9, 8, 2, 4, 6, 7, 1],
  [7, 1, 5, 6, 3, 8, 2, 9, 4],
  [6, 2, 9, 4, 1, 7, 8, 5, 3],
];

export const AUDITORY_INVERSE: Sequences = [
  [7, 3],
  [9, 1],
  [7, 2, 3],
  [4, 8, 6],
  [1, 9, 2, 5],
  [3, 6, 4, 7],
  [8, 4, 1, 5, 7],
  [2, 5, 9, 3, 6],
  [9, 7, 3, 8, 2, 1],
  [5, 4, 9, 6, 1, 3],
  [6, 1, 8, 5, 2, 7, 4],
  [9, 5, 3, 1, 4, 8, 2],
  [3, 7, 4, 9, 5, 2, 6, 1],
  [8, 2, 4, 1, 6, 3, 9, 7],
  [1, 5, 8, 3, 9, 7, 2, 4, 6],
  [9, 4, 7, 1, 6, 2, 5, 8, 3],
];
