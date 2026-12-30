import type { Voice } from "@/core/blocks/task-switching";

export interface SpokenDigit {
  digit: number;
  voice: Voice;
}

const spokenBy = (voice: Voice, digits: readonly number[]): SpokenDigit[] => digits.map((digit) => ({ digit, voice }));

/** "9m" = número 9 na voz masculina; "1f" = número 1 na voz feminina. */
const parse = (text: string): SpokenDigit[] =>
  text
    .trim()
    .split(/\s+/)
    .map((item) => ({ digit: Number(item[0]), voice: item[1] === "m" ? "masculina" : "feminina" }));

export const PARITY_TRAINING = spokenBy("masculina", [7, 2, 3, 4, 1, 8]);

export const PARITY_OFFICIAL = spokenBy(
  "masculina",
  [
    7, 3, 4, 1, 6, 8, 9, 2, 7, 3, 6, 1, 8, 4, 9, 2, 6, 9, 2, 1, 7, 3, 4, 8, 7, 6, 8, 3, 4, 9, 1, 8, 9, 4, 2, 1, 7, 3, 6,
    2,
  ],
);

export const MAGNITUDE_TRAINING = spokenBy("feminina", [8, 3, 9, 1, 4, 7]);

export const MAGNITUDE_OFFICIAL = spokenBy(
  "feminina",
  [
    8, 9, 7, 6, 3, 1, 2, 4, 8, 9, 3, 6, 1, 7, 2, 4, 3, 2, 4, 6, 8, 9, 7, 1, 8, 3, 1, 9, 7, 2, 6, 1, 2, 7, 4, 6, 8, 9, 3,
    4,
  ],
);

export const MIXED_TRAINING = parse("2f 6m 4m 2f 9f 1m");

export const MIXED_OFFICIAL = parse(`
  9m 4m 1f 7f 8f 3f 2f 6f 9m 4f 1f 7m 8m 3f 2m 6m
  9f 4f 1f 7m 8f 3f 2m 6m 9f 4f 1m 7m 8m 3f 2m 6m
  9f 4f 1m 7f 8f 3m 2f 6m 4m 2m 9f 8m 1m 7f 6m 3m
  4f 2m 9m 8f 1m 7m 6m 3m 4m 2f 9m 8m 1m 7f 6m 3f
  4m 2m 9f 8f 1f 7f 6f 3f 4m 2f 9f 8f 1f 7m 6f 3m
`);
