import type { Shop } from '../core/shop/shop';

export const SHOPS: readonly Shop[] = [
  {
    id: 'joss-cart',
    name: "Joss's Cart",
    stock: ['minor-potion', 'antidote', 'bitterroot'],
  },
  {
    id: 'smithy-rack',
    name: 'Hearthmere Smithy',
    stock: ['boar-spear', 'iron-sword', 'padded-coat', 'oak-shield'],
  },
];
