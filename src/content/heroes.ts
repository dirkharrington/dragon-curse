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
      { level: 13, skillId: 'stand-fast' },
      { level: 17, skillId: 'quench' },
    ],
    gear: { weapon: 'smiths-hammer', armour: 'leather-apron' },
  },
  {
    id: 'wren',
    name: 'Wren',
    sprite: 'wren',
    joinsAt: 12,
    base: { hp: 25, mp: 8, strength: 7, toughness: 4, agility: 12, wisdom: 5 },
    growth: { hp: 5, mp: 2, strength: 2, toughness: 1.4, agility: 1.9, wisdom: 1.2 },
    skills: [
      { level: 3, skillId: 'pin-down' },
      { level: 7, skillId: 'fire-arrow' },
      { level: 11, skillId: 'arrow-rain' },
      { level: 15, skillId: 'grans-tea' },
      { level: 19, skillId: 'heartshot' },
    ],
    gear: { weapon: 'hunters-bow', armour: 'rangers-cloak' },
  },
];

/** The heroes who are there from the start. */
export const STARTING_PARTY: readonly string[] = ['rowan'];
