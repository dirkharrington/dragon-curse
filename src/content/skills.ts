import { ATTACK, type Skill } from '../core/battle/effects';

/** What heroes can learn. */
const HERO_SKILLS: readonly Skill[] = [
  {
    id: 'hammer-blow',
    name: 'Hammer Blow',
    description: 'One mighty swing, straight from the anvil.',
    cost: 3,
    target: 'one-foe',
    effects: [{ type: 'strike', power: 1.7, element: null }],
    says: '{name} swings as if at the anvil!',
  },
  {
    id: 'bind-wounds',
    name: 'Bind Wounds',
    description: 'Every smith learns how to treat a burn. Restores some HP.',
    cost: 4,
    target: 'one-ally',
    effects: [{ type: 'heal', amount: 26, perWisdom: 1.5 }],
    says: '{name} binds the wounds.',
  },
  {
    id: 'ringing-strike',
    name: 'Ringing Strike',
    description: 'A blow that rings like a bell. Often stuns.',
    cost: 4,
    target: 'one-foe',
    effects: [
      { type: 'strike', power: 0.9, element: null },
      { type: 'afflict', status: 'stun', chance: 0.7 },
    ],
    says: '{name} strikes, and the air rings!',
  },
  {
    id: 'spark-shower',
    name: 'Spark Shower',
    description: 'Hot sparks for everyone on the other side.',
    cost: 6,
    target: 'all-foes',
    effects: [{ type: 'blast', amount: 12, perWisdom: 1, element: 'fire' }],
    says: '{name} strikes a shower of sparks!',
  },
];

const ENEMY = { description: '', cost: 0, target: 'one-foe' } as const;

/** What enemies do. They need no magic, but those with a cost can be silenced. */
const ENEMY_SKILLS: readonly Skill[] = [
  {
    ...ENEMY,
    id: 'gnaw',
    name: 'Gnaw',
    effects: [{ type: 'strike', power: 1.35, element: null }],
    says: '{name} gnaws at the nearest leg!',
  },
  {
    ...ENEMY,
    id: 'flour-cloud',
    name: 'Flour Cloud',
    effects: [{ type: 'afflict', status: 'sleep', chance: 0.45 }],
    says: '{name} shakes sleepy dust from its wings.',
  },
  {
    ...ENEMY,
    id: 'spores',
    name: 'Spores',
    effects: [
      { type: 'strike', power: 0.6, element: null },
      { type: 'afflict', status: 'poison', chance: 0.5 },
    ],
    says: '{name} puffs out green spores!',
  },
  {
    ...ENEMY,
    id: 'candle-flame',
    name: 'Candle Flame',
    cost: 1,
    effects: [
      { type: 'blast', amount: 5, perWisdom: 0.4, element: 'fire' },
      { type: 'afflict', status: 'burn', chance: 0.25 },
    ],
    says: '{name} flares up!',
  },
  {
    ...ENEMY,
    id: 'lie-in-wait',
    name: 'Lie in Wait',
    target: 'self',
    effects: [{ type: 'windUp', next: 'ambush' }],
    says: '{name} vanishes into the ground. The earth trembles...',
  },
  {
    ...ENEMY,
    id: 'ambush',
    name: 'Ambush',
    effects: [{ type: 'strike', power: 2, element: null }],
    says: '{name} bursts out of the ground!',
  },
  {
    ...ENEMY,
    id: 'sniff-about',
    name: 'Sniff About',
    target: 'self',
    effects: [],
    says: '{name} sniffs the air. It has found your lunch.',
  },
  {
    ...ENEMY,
    id: 'rear-up',
    name: 'Rear Up',
    target: 'self',
    effects: [{ type: 'windUp', next: 'crushing-bite' }],
    says: '{name} rears up and opens its jaws wide. Brace yourself!',
  },
  {
    ...ENEMY,
    id: 'crushing-bite',
    name: 'Crushing Bite',
    effects: [{ type: 'strike', power: 3.2, element: null }],
    says: '{name} bites down with all its weight!',
  },
  {
    ...ENEMY,
    id: 'tail-sweep',
    name: 'Tail Sweep',
    target: 'all-foes',
    effects: [{ type: 'strike', power: 0.9, element: null }],
    says: '{name} sweeps its tail across the floor!',
  },
];

/** Every skill of the game. */
export const SKILLS: readonly Skill[] = [
  {
    id: ATTACK,
    name: 'Attack',
    description: 'A blow with the weapon in hand.',
    cost: 0,
    target: 'one-foe',
    effects: [{ type: 'strike', power: 1, element: null }],
    says: '{name} attacks!',
  },
  ...HERO_SKILLS,
  ...ENEMY_SKILLS,
];
