import type { Item } from '../core/items/bag';

export const ITEMS: readonly Item[] = [
  {
    id: 'minor-potion',
    name: 'Minor Potion',
    description: 'A bitter red draught. Restores 40 HP.',
    limit: 9,
  },
  {
    id: 'kings-blade',
    name: "King's Blade",
    description: 'A ceremonial sword for the king, wrapped in oilcloth.',
    limit: 1,
  },
  {
    id: 'lost-ember',
    name: 'Lost Ember',
    description: 'A warm red stone that never cools. Someone must collect these.',
    limit: 20,
  },
];
