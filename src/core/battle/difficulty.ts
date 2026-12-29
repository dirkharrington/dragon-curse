/** How hard the battles are, from the easiest to the hardest. */
export const DIFFICULTIES = ['easy', 'normal', 'hard'] as const;

/** One of the levels. */
export type Difficulty = (typeof DIFFICULTIES)[number];

/**
 * The share of the usual harm that the blows and spells of enemies do. Nothing else depends on
 * the level, so a victory is worth the same on each of them.
 */
export const HARM: Readonly<Record<Difficulty, number>> = { easy: 0.8, normal: 1, hard: 1.1 };
