import type { Zone } from '../core/battle/battle';

/** Where wild creatures live, and which of them go about together. */
export const ZONES: readonly Zone[] = [
  {
    id: 'mill-cellar',
    steps: [12, 22],
    background: 'cellar',
    groups: [
      { weight: 4, foes: ['cellar-rat'] },
      { weight: 2, foes: ['cellar-rat', 'cellar-rat'] },
      { weight: 2, foes: ['flour-moth', 'cellar-rat'] },
      { weight: 1, foes: ['flour-moth', 'flour-moth'] },
      { weight: 2, foes: ['barrel-beetle'] },
    ],
  },
  {
    id: 'old-barrow',
    steps: [14, 24],
    background: 'barrow',
    groups: [
      { weight: 2, foes: ['cellar-rat', 'cellar-rat', 'cellar-rat'] },
      { weight: 2, foes: ['barrel-beetle', 'cellar-rat'] },
      { weight: 3, foes: ['sporecap'] },
      { weight: 2, foes: ['sporecap', 'flour-moth'] },
      { weight: 2, foes: ['candlewisp'] },
      { weight: 1, foes: ['candlewisp', 'cellar-rat'] },
      { weight: 2, foes: ['burrow-thief'] },
    ],
  },
  {
    id: 'vale-meadows',
    steps: [16, 28],
    background: 'vale',
    groups: [
      { weight: 3, foes: ['hedge-wolf'] },
      { weight: 2, foes: ['toll-goat'] },
      { weight: 1, foes: ['hedge-wolf', 'hedge-wolf'] },
      { weight: 2, foes: ['stormcrow'] },
    ],
  },
  {
    id: 'vale-woods',
    steps: [12, 22],
    background: 'vale',
    groups: [
      { weight: 3, foes: ['hedge-wolf', 'hedge-wolf'] },
      { weight: 2, foes: ['hedge-wolf', 'stormcrow'] },
      { weight: 1, foes: ['sporecap', 'sporecap'] },
    ],
  },
  {
    id: 'vale-hills',
    steps: [14, 24],
    background: 'vale',
    groups: [
      { weight: 3, foes: ['toll-goat'] },
      { weight: 2, foes: ['stormcrow', 'stormcrow'] },
      { weight: 1, foes: ['toll-goat', 'stormcrow'] },
    ],
  },
  {
    id: 'vale-fields',
    steps: [8, 16],
    background: 'vale',
    groups: [
      { weight: 3, foes: ['strawman'] },
      { weight: 1, foes: ['strawman', 'strawman'] },
      { weight: 1, foes: ['strawman', 'stormcrow'] },
    ],
  },
  {
    id: 'undercroft-upper',
    steps: [18, 30],
    background: 'crypt',
    groups: [
      { weight: 3, foes: ['pale-squire'] },
      { weight: 2, foes: ['ink-bat', 'ink-bat'] },
      { weight: 2, foes: ['shiver'] },
      { weight: 2, foes: ['pale-squire', 'ink-bat'] },
    ],
  },
  {
    id: 'undercroft-lower',
    steps: [18, 30],
    background: 'crypt',
    groups: [
      { weight: 3, foes: ['pale-squire', 'ink-bat'] },
      { weight: 2, foes: ['shiver', 'pale-squire'] },
      { weight: 2, foes: ['pale-squire', 'pale-squire'] },
      { weight: 1, foes: ['strongbox'] },
    ],
  },
  {
    id: 'thornwood',
    steps: [16, 28],
    background: 'wood',
    groups: [
      { weight: 3, foes: ['thornling'] },
      { weight: 2, foes: ['wayward-sign'] },
      { weight: 2, foes: ['whisper-moth'] },
      { weight: 1, foes: ['moss-boar'] },
    ],
  },
  {
    id: 'thornwood-deep',
    steps: [20, 32],
    background: 'wood',
    groups: [
      { weight: 3, foes: ['thornling', 'thornling'] },
      { weight: 2, foes: ['whisper-moth', 'wayward-sign'] },
      { weight: 2, foes: ['moss-boar'] },
      { weight: 1, foes: ['whisper-moth', 'thornling', 'whisper-moth'] },
    ],
  },
  {
    id: 'hollow-oak',
    steps: [18, 30],
    background: 'roots',
    groups: [
      { weight: 3, foes: ['acorn-knight', 'thornling'] },
      { weight: 2, foes: ['hollow-owl', 'whisper-moth'] },
      { weight: 2, foes: ['acorn-knight', 'acorn-knight'] },
    ],
  },
  {
    id: 'oak-roots',
    steps: [18, 30],
    background: 'roots',
    groups: [
      { weight: 3, foes: ['hollow-owl', 'acorn-knight'] },
      { weight: 2, foes: ['thornling', 'hollow-owl', 'thornling'] },
      { weight: 2, foes: ['acorn-knight', 'whisper-moth', 'acorn-knight'] },
    ],
  },
  {
    id: 'grey-coast',
    steps: [18, 30],
    background: 'shore',
    groups: [
      { weight: 3, foes: ['squatter-crab', 'bold-gull'] },
      { weight: 2, foes: ['bold-gull', 'bold-gull'] },
      { weight: 2, foes: ['oilskin'] },
      { weight: 1, foes: ['squatter-crab', 'squatter-crab'] },
    ],
  },
  {
    id: 'lighthouse',
    steps: [20, 32],
    background: 'lamp-dark',
    groups: [
      { weight: 3, foes: ['wickling', 'wickling'] },
      { weight: 2, foes: ['oilskin'] },
      { weight: 2, foes: ['wickling', 'oilskin'] },
    ],
  },
  {
    id: 'lighthouse-stair',
    steps: [20, 32],
    background: 'lamp-dark',
    groups: [
      { weight: 3, foes: ['oilskin', 'wickling'] },
      { weight: 2, foes: ['wickling', 'wickling', 'wickling'] },
      { weight: 2, foes: ['oilskin', 'oilskin'] },
    ],
  },
  {
    id: 'grey-sound',
    steps: [16, 28],
    background: 'sea',
    groups: [
      { weight: 3, foes: ['lantern-jelly', 'lantern-jelly'] },
      { weight: 2, foes: ['timber-shark'] },
      { weight: 2, foes: ['bold-gull', 'lantern-jelly', 'bold-gull'] },
    ],
  },
  {
    id: 'islands',
    steps: [20, 32],
    background: 'shore',
    groups: [
      { weight: 3, foes: ['squatter-crab', 'lantern-jelly'] },
      { weight: 2, foes: ['bold-gull', 'bold-gull', 'bold-gull'] },
      { weight: 2, foes: ['squatter-crab', 'squatter-crab', 'bold-gull'] },
    ],
  },
  {
    id: 'mine-upper',
    steps: [20, 32],
    background: 'gallery',
    groups: [
      { weight: 3, foes: ['lamp-bug', 'overtime-mole'] },
      { weight: 2, foes: ['lamp-bug', 'lamp-bug', 'lamp-bug'] },
      { weight: 2, foes: ['grumblestone'] },
      { weight: 1, foes: ['overtime-mole', 'overtime-mole'] },
    ],
  },
  {
    id: 'mine-junction',
    steps: [20, 32],
    background: 'gallery',
    groups: [
      { weight: 3, foes: ['runaway', 'lamp-bug'] },
      { weight: 2, foes: ['grumblestone', 'overtime-mole'] },
      { weight: 2, foes: ['firedamp', 'lamp-bug'] },
      { weight: 1, foes: ['runaway', 'runaway'] },
    ],
  },
  {
    id: 'mine-deep',
    steps: [20, 32],
    background: 'gallery',
    groups: [
      { weight: 3, foes: ['tallyman'] },
      { weight: 2, foes: ['firedamp', 'grumblestone'] },
      { weight: 2, foes: ['runaway', 'overtime-mole'] },
      { weight: 1, foes: ['firedamp', 'firedamp'] },
    ],
  },
  {
    id: 'long-sand',
    steps: [28, 42],
    background: 'long-sand',
    groups: [
      { weight: 3, foes: ['sand-skate', 'dust-devil'] },
      { weight: 2, foes: ['glass-scorpion'] },
      { weight: 2, foes: ['sand-skate', 'sand-skate'] },
      { weight: 1, foes: ['dust-devil', 'dust-devil'] },
    ],
  },
  {
    id: 'glass-sea',
    steps: [26, 40],
    background: 'glass-sea',
    groups: [
      { weight: 3, foes: ['glass-scorpion', 'dust-devil'] },
      { weight: 2, foes: ['glass-scorpion', 'sand-skate'] },
      { weight: 1, foes: ['glass-scorpion', 'glass-scorpion'] },
    ],
  },
  {
    id: 'qasr-upper',
    steps: [26, 40],
    background: 'temple',
    groups: [
      { weight: 3, foes: ['hour-scarab', 'unravelled'] },
      { weight: 2, foes: ['unravelled', 'unravelled'] },
      { weight: 2, foes: ['stone-jackal'] },
      { weight: 1, foes: ['hour-scarab', 'hour-scarab'] },
    ],
  },
  {
    id: 'qasr-lower',
    steps: [26, 40],
    background: 'temple',
    groups: [
      { weight: 3, foes: ['stone-jackal', 'hour-scarab'] },
      { weight: 2, foes: ['stone-jackal', 'unravelled'] },
      { weight: 2, foes: ['unravelled', 'hour-scarab', 'unravelled'] },
    ],
  },
  {
    id: 'north-sea',
    steps: [30, 46],
    background: 'north-sea',
    groups: [
      { weight: 3, foes: ['tusker'] },
      { weight: 1, foes: ['tusker', 'tusker'] },
    ],
  },
  {
    id: 'snowfield',
    steps: [26, 40],
    background: 'snowfield',
    groups: [
      { weight: 3, foes: ['rime-wolf', 'rime-wolf'] },
      { weight: 2, foes: ['snowdrift', 'rime-wolf'] },
      { weight: 1, foes: ['snowdrift', 'snowdrift'] },
      { weight: 1, foes: ['rime-wolf', 'rime-wolf', 'rime-wolf'] },
    ],
  },
  {
    id: 'glacier-upper',
    steps: [22, 34],
    background: 'glacier',
    groups: [
      { weight: 3, foes: ['pale-moth', 'frost-lantern'] },
      { weight: 2, foes: ['pale-moth', 'pale-moth'] },
      { weight: 1, foes: ['bearer'] },
    ],
  },
  {
    id: 'glacier-lower',
    steps: [22, 34],
    background: 'glacier',
    groups: [
      { weight: 3, foes: ['bearer', 'pale-moth'] },
      { weight: 2, foes: ['frost-lantern', 'frost-lantern'] },
      { weight: 1, foes: ['bearer', 'frost-lantern'] },
    ],
  },
  {
    id: 'ash-pass',
    steps: [18, 30],
    background: 'ash',
    groups: [
      { weight: 3, foes: ['cinder-hare', 'cinder-hare'] },
      { weight: 2, foes: ['smut', 'smut', 'smut'] },
      { weight: 2, foes: ['cinder-hare', 'smut'] },
    ],
  },
  {
    id: 'ash-slopes',
    steps: [18, 30],
    background: 'ash',
    groups: [
      { weight: 3, foes: ['ember-adder', 'cinder-hare'] },
      { weight: 2, foes: ['slagback'] },
      { weight: 2, foes: ['slagback', 'smut'] },
      { weight: 1, foes: ['ember-adder', 'ember-adder'] },
    ],
  },
  {
    id: 'peak-upper',
    steps: [18, 30],
    background: 'halls',
    groups: [
      { weight: 3, foes: ['smoke-warden', 'smut'] },
      { weight: 2, foes: ['bell-ram'] },
      { weight: 2, foes: ['smut', 'smut', 'smut'] },
      { weight: 1, foes: ['bell-ram', 'smut'] },
    ],
  },
  {
    id: 'peak-lower',
    steps: [18, 30],
    background: 'halls',
    groups: [
      { weight: 3, foes: ['smoke-warden', 'ember-adder'] },
      { weight: 2, foes: ['bell-ram', 'smoke-warden'] },
      { weight: 2, foes: ['slagback', 'ember-adder'] },
      { weight: 1, foes: ['smoke-warden', 'smoke-warden'] },
    ],
  },
  {
    id: 'moor',
    steps: [30, 46],
    background: 'moor',
    groups: [
      { weight: 3, foes: ['hearsay', 'hearsay'] },
      { weight: 2, foes: ['nearly'] },
      { weight: 2, foes: ['nearly', 'hearsay'] },
      { weight: 1, foes: ['hearsay', 'hearsay', 'hearsay'] },
    ],
  },
  {
    id: 'spire-lower',
    steps: [38, 56],
    background: 'shelves',
    groups: [
      { weight: 3, foes: ['comma', 'comma', 'comma'] },
      { weight: 3, foes: ['full-stop', 'comma'] },
      { weight: 2, foes: ['something', 'comma'] },
      { weight: 1, foes: ['something', 'something'] },
    ],
  },
  {
    id: 'spire-upper',
    steps: [38, 56],
    background: 'shelves',
    groups: [
      { weight: 3, foes: ['quotation', 'quotation'] },
      { weight: 3, foes: ['parenthesis', 'quotation'] },
      { weight: 2, foes: ['proofreader'] },
      { weight: 1, foes: ['proofreader', 'parenthesis'] },
    ],
  },
  {
    id: 'forge-upper',
    steps: [34, 50],
    background: 'cold-forge',
    groups: [
      { weight: 3, foes: ['offcut', 'offcut', 'offcut'] },
      { weight: 3, foes: ['old-bellows', 'offcut'] },
      { weight: 1, foes: ['old-bellows', 'old-bellows'] },
    ],
  },
  {
    id: 'forge-lower',
    steps: [34, 50],
    background: 'cold-forge',
    groups: [
      { weight: 3, foes: ['practice-piece', 'offcut'] },
      { weight: 3, foes: ['old-bellows', 'offcut', 'offcut'] },
      { weight: 1, foes: ['practice-piece', 'old-bellows'] },
    ],
  },
];
