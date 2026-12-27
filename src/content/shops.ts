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
  {
    id: 'armoury',
    name: "Hobb's Armoury",
    stock: ['steel-sword', 'knights-mace', 'chain-shirt', 'guards-plate', 'kite-shield'],
  },
  {
    id: 'apothecary',
    name: "Nettie's Apothecary",
    stock: ['minor-potion', 'potion', 'mana-tonic', 'antidote', 'salve', 'bitterroot'],
  },
  {
    id: 'scrap-crate',
    name: "Orla's Scrap",
    stock: ['iron-scrap', 'sharp-fang', 'ember-glass'],
  },
  {
    id: 'ebba-works',
    name: "Ebba's Works",
    stock: ['yew-bow', 'bark-mail', 'round-of-oak', 'iron-scrap', 'sharp-fang', 'old-steel'],
  },
  {
    id: 'sorrel-herbs',
    name: "Sorrel's Herbs",
    stock: ['minor-potion', 'potion', 'waking-salts', 'mana-tonic', 'antidote', 'salve', 'bitterroot'],
  },
  {
    id: 'thora-slip',
    name: "Thora's Slip",
    stock: ['whalebone-staff', 'seal-coat', 'whalebone-shield', 'iron-scrap', 'sharp-fang', 'old-steel', 'heartwood'],
  },
  {
    id: 'posy-cupboard',
    name: "Posy's Cupboard",
    stock: ['potion', 'waking-salts', 'mana-tonic', 'antidote', 'salve', 'bitterroot'],
  },
  {
    id: 'works-five',
    name: 'Works No. 5',
    stock: ['crank-bow', 'pit-crook', 'copper-rod', 'pit-coat', 'oven-door', 'iron-scrap', 'sharp-fang', 'old-steel', 'heartwood'],
  },
  {
    id: 'qadir-carpet',
    name: "Qadir's Carpet",
    stock: [
      'sun-prism',
      'dune-cloak',
      'sand-buckler',
      'strong-potion',
      'waking-salts',
      'mana-tonic',
      'antidote',
      'salve',
      'bitterroot',
      'old-steel',
      'heartwood',
    ],
  },
  {
    id: 'nima-stall',
    name: "Nima's Stall",
    stock: ['potion', 'strong-potion', 'waking-salts', 'mana-tonic', 'antidote', 'salve', 'bitterroot'],
  },
  {
    id: 'birna-shelf',
    name: 'The Patient Seal',
    stock: ['strong-potion', 'great-potion', 'waking-salts', 'mana-tonic', 'hot-stone', 'antidote', 'salve', 'bitterroot'],
  },
  {
    id: 'gyda-forge',
    name: "Gyda's Forge",
    stock: [
      'rimewood-bow',
      'narwhal-staff',
      'reindeer-coat',
      'floe-shield',
      'bears-tooth',
      'old-steel',
      'heartwood',
      'frost-glass',
    ],
  },
  {
    id: 'sigge-stall',
    name: "Sigge's Stall",
    stock: [
      'strong-potion',
      'great-potion',
      'waking-salts',
      'mana-tonic',
      'antidote',
      'salve',
      'bitterroot',
      'ear-muffs',
    ],
  },
  {
    id: 'hadda-forge',
    name: "Hadda's Forge",
    stock: [
      'cinder-bow',
      'keepers-crook',
      'obsidian-rod',
      'keepers-felt',
      'basalt-plate',
      'scale-shield',
      'old-steel',
      'heartwood',
      'ember-glass',
    ],
  },
];
