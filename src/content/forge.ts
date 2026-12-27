import type { ForgeBook } from '../core/forge/forge';

const ELEMENTAL = { slots: ['weapon'], recipe: null } as const;
const WORN = ['armour', 'shield', 'charm'] as const;

/** What every smith of the kingdom asks for, and what can be done. */
export const FORGE: ForgeBook = {
  upgrades: [
    { gold: 30, materials: { 'iron-scrap': 2 } },
    { gold: 60, materials: { 'iron-scrap': 3, 'sharp-fang': 1 } },
    { gold: 140, materials: { 'old-steel': 2, 'sharp-fang': 1 } },
    { gold: 400, materials: { 'old-steel': 3, heartwood: 2 } },
    // The last one needs what only the desert has.
    { gold: 900, materials: { heartwood: 2, sunsteel: 2 } },
  ],
  tempers: [
    {
      id: 'keen',
      name: 'Keen',
      description: 'An edge that finds the gaps. One blow in eight is a critical hit.',
      slots: ['weapon'],
      price: { gold: 120, materials: { 'sharp-fang': 3 } },
      recipe: null,
    },
    {
      ...ELEMENTAL,
      id: 'ember',
      name: 'Ember',
      description: 'The blade never cools. Blows burn like fire.',
      price: { gold: 120, materials: { 'ember-glass': 2 } },
    },
    {
      ...ELEMENTAL,
      id: 'frost',
      name: 'Frost',
      description: 'Rime grows along the blade. Blows bite like frost.',
      price: { gold: 120, materials: { 'frost-glass': 2 } },
    },
    {
      ...ELEMENTAL,
      id: 'storm',
      name: 'Storm',
      description: 'It hums before the rain. Blows crack like thunder.',
      price: { gold: 120, materials: { 'storm-glass': 2 } },
    },
    {
      id: 'ward',
      name: 'Ward',
      description: 'Takes a quarter off all damage by fire, frost and storm. One piece is enough.',
      slots: WORN,
      price: { gold: 100, materials: { 'ember-glass': 1, 'frost-glass': 1, 'storm-glass': 1 } },
      recipe: null,
    },
    {
      id: 'steadfast',
      name: 'Steadfast',
      description: 'For those who stay at their post. Defend lets even less through. One piece is enough.',
      slots: WORN,
      price: { gold: 100, materials: { 'old-steel': 2 } },
      recipe: 'recipe-steadfast',
    },
    {
      id: 'thorn',
      name: 'Thorn',
      description: 'What strikes it will be struck. A quarter of every blow goes back. One piece is enough.',
      slots: WORN,
      price: { gold: 160, materials: { heartwood: 1, 'sharp-fang': 2 } },
      recipe: 'recipe-thorn',
    },
    {
      id: 'tide',
      name: 'Tide',
      description: 'What it takes, it brings back. An eighth of every blow returns to you as health.',
      slots: ['weapon'],
      price: { gold: 200, materials: { pearl: 2 } },
      recipe: 'recipe-tide',
    },
    {
      id: 'wellspring',
      name: 'Wellspring',
      description: 'Quenched in water that never saw the sun. Every blow gives back a little magic.',
      slots: ['weapon'],
      price: { gold: 260, materials: { heartwood: 1, 'frost-glass': 1, 'storm-glass': 1 } },
      recipe: 'recipe-wellspring',
    },
    {
      id: 'mirage',
      name: 'Mirage',
      description: 'There seem to be two of you. One blow in ten hits the other one. One piece is enough.',
      slots: WORN,
      price: { gold: 260, materials: { 'storm-glass': 1, 'frost-glass': 1, sunsteel: 1 } },
      recipe: 'recipe-mirage',
    },
    {
      id: 'echo',
      name: 'Echo',
      description: 'Strike once, and listen. One blow in six lands a second time.',
      slots: ['weapon'],
      price: { gold: 340, materials: { 'frost-glass': 2, heartwood: 1, sunsteel: 1 } },
      recipe: 'recipe-echo',
    },
    {
      id: 'hearth',
      name: 'Hearth',
      description: 'Lit from the inside, with the door shut. Every round, a little health comes back. One piece is enough.',
      slots: WORN,
      price: { gold: 380, materials: { 'ember-glass': 2, heartwood: 1, sunsteel: 1 } },
      recipe: 'recipe-hearth',
    },
    {
      id: 'last',
      name: 'Last Word',
      description: 'It knows how the sentence ends. Whoever is nearly beaten takes half as much again.',
      slots: ['weapon'],
      price: { gold: 1200, materials: { sunsteel: 3, heartwood: 2 } },
      recipe: 'recipe-last',
    },
  ],
  marks: {
    weapon: { name: 'First Word', description: 'The first blow of a battle is always a critical hit.' },
    armour: { name: 'Not Yet', description: 'Once in a battle, a blow that should fell you leaves 1 HP.' },
    shield: { name: 'Turned Away', description: 'Half of all poison, sleep and other trouble slides off.' },
    charm: { name: 'Slow Spring', description: 'A little magic comes back every round.' },
  },
};
