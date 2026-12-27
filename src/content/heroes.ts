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
      { level: 25, skillId: 'falling-star' },
      { level: 34, skillId: 'round-the-forge' },
      { level: 39, skillId: 'first-light' },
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
      { level: 24, skillId: 'two-birds' },
      { level: 34, skillId: 'into-the-drift' },
      { level: 38, skillId: 'three-for-a-girl' },
    ],
    gear: { weapon: 'hunters-bow', armour: 'rangers-cloak' },
  },
  {
    id: 'osric',
    name: 'Osric',
    sprite: 'osric',
    joinsAt: 17,
    base: { hp: 24, mp: 14, strength: 6, toughness: 5, agility: 7, wisdom: 9 },
    growth: { hp: 4.8, mp: 3.4, strength: 1.5, toughness: 1.6, agility: 1.1, wisdom: 2.2 },
    skills: [
      { level: 3, skillId: 'steady-hands' },
      { level: 6, skillId: 'cold-water' },
      { level: 10, skillId: 'shelter' },
      { level: 14, skillId: 'all-hands' },
      { level: 18, skillId: 'not-yet' },
      { level: 21, skillId: 'high-water' },
      { level: 26, skillId: 'fresh-sheets' },
      { level: 35, skillId: 'house-call' },
      { level: 39, skillId: 'spring-tide' },
    ],
    gear: { weapon: 'driftwood-staff', armour: 'rangers-cloak' },
  },
  {
    id: 'tamsin',
    name: 'Tamsin',
    sprite: 'tamsin',
    joinsAt: 22,
    base: { hp: 22, mp: 16, strength: 5, toughness: 4, agility: 10, wisdom: 10 },
    growth: { hp: 4.4, mp: 3.6, strength: 1.3, toughness: 1.4, agility: 1.5, wisdom: 2.5 },
    skills: [
      { level: 3, skillId: 'loose-spark' },
      { level: 7, skillId: 'burning-glass' },
      { level: 12, skillId: 'down-the-line' },
      { level: 16, skillId: 'lights-out' },
      { level: 20, skillId: 'thunderclap' },
      { level: 27, skillId: 'whole-sky' },
      { level: 34, skillId: 'slow-lightning' },
      { level: 38, skillId: 'northern-lights' },
    ],
    gear: { weapon: 'glass-rod', armour: 'glassblowers-coat' },
  },
];

/** The heroes who are there from the start. */
export const STARTING_PARTY: readonly string[] = ['rowan'];
