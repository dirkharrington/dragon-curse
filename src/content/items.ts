import type { Gear, Item, KeyItem, Material, Potion } from '../core/items/bag';

const POTION = { kind: 'potion', limit: 9, target: 'one-ally' } as const;
const GEAR = { kind: 'gear', wearers: null } as const;
const KEY = { kind: 'key', price: null } as const;
const MATERIAL = { kind: 'material', limit: 99 } as const;

const POTIONS: readonly Potion[] = [
  {
    ...POTION,
    id: 'minor-potion',
    name: 'Minor Potion',
    description: 'A bitter red draught. Restores 40 HP.',
    price: 10,
    effects: [{ type: 'heal', amount: 40, perWisdom: 0 }],
  },
  {
    ...POTION,
    id: 'potion',
    name: 'Potion',
    description: 'Twice as bitter, so it must be good. Restores 100 HP.',
    price: 40,
    effects: [{ type: 'heal', amount: 100, perWisdom: 0 }],
  },
  {
    ...POTION,
    id: 'mana-tonic',
    name: 'Mana Tonic',
    description: 'Blue, cold and slightly loud. Restores 40 MP.',
    price: 120,
    effects: [{ type: 'restore', amount: 40 }],
  },
  {
    ...POTION,
    id: 'antidote',
    name: 'Antidote',
    description: 'Chalk and mint. Cures poison.',
    price: 8,
    effects: [{ type: 'cure', statuses: ['poison'] }],
  },
  {
    ...POTION,
    id: 'salve',
    name: 'Salve',
    description: 'Smells of pine. Cures burns, poison, sleep, silence and stun.',
    price: 30,
    effects: [{ type: 'cure', statuses: ['poison', 'burn', 'sleep', 'silence', 'stun'] }],
  },
  {
    ...POTION,
    id: 'bitterroot',
    name: 'Bitterroot',
    description: 'Smells so bad that wild creatures stay away for 100 steps.',
    target: 'all-allies',
    price: 20,
    effects: [{ type: 'repel', steps: 100 }],
  },
];

const GEARS: readonly Gear[] = [
  {
    ...GEAR,
    id: 'smiths-hammer',
    name: "Smith's Hammer",
    description: 'Made for horseshoes. It does not know the difference.',
    slot: 'weapon',
    bonus: { attack: 5 },
    price: 20,
  },
  {
    ...GEAR,
    id: 'boar-spear',
    name: 'Boar Spear',
    description: 'Keeps the boar at the other end.',
    slot: 'weapon',
    bonus: { attack: 9 },
    price: 60,
  },
  {
    ...GEAR,
    id: 'iron-sword',
    name: 'Iron Sword',
    description: 'Plain, straight and honest. You sharpened it yourself.',
    slot: 'weapon',
    bonus: { attack: 14 },
    price: 140,
  },
  {
    ...GEAR,
    id: 'leather-apron',
    name: 'Leather Apron',
    description: 'Has stopped a thousand sparks and one angry goat.',
    slot: 'armour',
    bonus: { defence: 3 },
    price: 10,
  },
  {
    ...GEAR,
    id: 'padded-coat',
    name: 'Padded Coat',
    description: 'Wool, linen and more wool. Warm in summer, sadly.',
    slot: 'armour',
    bonus: { defence: 8 },
    price: 70,
  },
  {
    ...GEAR,
    id: 'pot-lid',
    name: 'Pot Lid',
    description: 'A lid from a very large pot. Rings when it is hit.',
    slot: 'shield',
    bonus: { defence: 3 },
    price: 16,
  },
  {
    ...GEAR,
    id: 'oak-shield',
    name: 'Oak Shield',
    description: 'Oak planks with an iron rim. Heavier than it looks.',
    slot: 'shield',
    bonus: { defence: 7 },
    price: 60,
  },
  {
    ...GEAR,
    id: 'lucky-horseshoe',
    name: 'Lucky Horseshoe',
    description: 'The horse was very fast. Some of that is left.',
    slot: 'charm',
    bonus: { agility: 6 },
    price: 90,
  },
];

const KEYS: readonly KeyItem[] = [
  {
    ...KEY,
    id: 'kings-blade',
    name: "King's Blade",
    description: 'A ceremonial sword for the king, wrapped in oilcloth.',
    limit: 1,
  },
  {
    ...KEY,
    id: 'kings-scabbard',
    name: "King's Scabbard",
    description: 'Black leather and silver. There are tooth marks on it now.',
    limit: 1,
  },
  {
    ...KEY,
    id: 'lost-ember',
    name: 'Lost Ember',
    description: 'A warm red stone that never cools. Someone must collect these.',
    limit: 20,
  },
];

const MATERIALS: readonly Material[] = [
  {
    ...MATERIAL,
    id: 'iron-scrap',
    name: 'Iron Scrap',
    description: 'Bent nails and half a hinge. A smith sees a sword in it.',
    price: 12,
  },
  {
    ...MATERIAL,
    id: 'sharp-fang',
    name: 'Sharp Fang',
    description: 'Ground to powder, it gives steel its bite.',
    price: 24,
  },
  {
    ...MATERIAL,
    id: 'old-steel',
    name: 'Old Steel',
    description: 'From the days when the castle was new. Nobody can make it now.',
    price: 60,
  },
  {
    ...MATERIAL,
    id: 'ember-glass',
    name: 'Ember Glass',
    description: 'Sand that was too close to a very big fire. Still warm.',
    price: 40,
  },
  {
    ...MATERIAL,
    id: 'frost-glass',
    name: 'Frost Glass',
    description: 'It has been in your pocket for an hour and has not melted.',
    price: 40,
  },
  {
    ...MATERIAL,
    id: 'storm-glass',
    name: 'Storm Glass',
    description: 'Left behind where lightning struck. It tickles.',
    price: 40,
  },
  {
    ...MATERIAL,
    id: 'heartwood',
    name: 'Heartwood',
    description: 'From the oldest trees of Thornwood. It burns for days.',
    price: 120,
  },
  {
    ...MATERIAL,
    id: 'sunsteel',
    name: 'Sunsteel',
    description: 'Dug out of the desert at noon. It shines in the dark.',
    price: 300,
  },
];

export const ITEMS: readonly Item[] = [...POTIONS, ...GEARS, ...MATERIALS, ...KEYS];
