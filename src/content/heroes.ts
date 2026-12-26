import type { HeroPlan } from '../core/party/hero';
import { HERO_NAME, HERO_SPRITE } from './characters';

/** Everyone who can join the party, with how they start and grow. */
export const HEROES: readonly HeroPlan[] = [
  {
    id: 'rowan',
    name: HERO_NAME,
    sprite: HERO_SPRITE,
    base: { hp: 30, mp: 6, strength: 8, toughness: 5, agility: 8, wisdom: 4 },
    growth: { hp: 6, mp: 1.7, strength: 2.2, toughness: 1.8, agility: 1.3, wisdom: 1 },
    skills: [
      { level: 2, skillId: 'hammer-blow' },
      { level: 4, skillId: 'bind-wounds' },
      { level: 6, skillId: 'ringing-strike' },
      { level: 8, skillId: 'spark-shower' },
      { level: 10, skillId: 'white-heat' },
    ],
    gear: { weapon: 'smiths-hammer', armour: 'leather-apron' },
  },
];

/** The heroes who are there from the start. */
export const STARTING_PARTY: readonly string[] = ['rowan'];
