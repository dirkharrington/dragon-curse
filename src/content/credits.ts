import type { CreditsCard } from './types';

/** Who and what made the game. What the player did comes before it, and is not written here. */
export const CREDITS: readonly CreditsCard[] = [
  {
    title: 'Made by hand, in code',
    lines: [
      { label: 'Every picture', value: 'drawn by a program' },
      { label: 'Every song', value: 'played by a small synthesiser' },
      { label: 'Every fight', value: 'fought by a robot first' },
      { label: 'Every joke', value: 'nobody would own up to it' },
    ],
  },
  {
    title: 'With the help of',
    lines: [
      { label: 'Phaser', value: 'the screen' },
      { label: 'TypeScript, Vite', value: 'the workshop' },
      { label: 'Vitest, Playwright', value: 'the tests' },
      { label: 'Tea', value: "Gran's" },
    ],
  },
  {
    title: 'No dragons were numbered',
    lines: [
      { label: 'One candle has been put out.' },
      { label: 'The goose is fine.' },
    ],
  },
  { title: 'Thank you for playing', lines: [{ label: 'There is more to find.' }] },
];
