import type { Formation } from '../../src/core/battle/battle';
import type { Difficulty } from '../../src/core/battle/difficulty';
import { MAX_LEVEL } from '../../src/core/party/hero';
import type { Content } from '../../src/core/state/state';
import { lookup } from '../../src/core/state/lookup';
import { outlook, type Outlook, type Trial } from './balance';

/** What every fight should be like. */
export const TARGETS = {
  /** A boss, for a party that is as strong as it should be by then. */
  boss: { least: 0.6, most: 0.85 },
  /** The same for the hardest fight of the game, which is one for the highest level. */
  hardest: { least: 0.45, most: 0.65 },
  /** How much less often the boss is beaten by a party that did not prepare. */
  gearIsWorth: 0.2,
  /** A boss, for a party that is `extraLevels` stronger than that. */
  strong: 0.95,
  extraLevels: 5,
  /** Wild creatures. */
  wild: { least: 0.95, mostHurt: 0.6 },
  /** The same on the other levels, where a boss also has to be easier or harder than on Normal. */
  levels: {
    easy: {
      boss: { least: 0.85, most: 1 },
      hardest: { least: 0.85, most: 1 },
      strong: 0.95,
      wild: 0.95,
    },
    hard: {
      boss: { least: 0.35, most: 0.8 },
      hardest: { least: 0.2, most: 1 },
      strong: 0.85,
      wild: 0.8,
    },
  },
} as const;

/**
 * Bosses whose fight hangs on when a wounded hero is helped. They do their harm in a few great
 * blows. The robot helps whoever is below a certain share of health, and a little more harm can
 * bring somebody just below it in time. So it says little how often a party as planned wins on
 * Hard. The stronger party does not hang on that, and is what counts for them.
 */
export const UNEVEN: ReadonlySet<string> = new Set(['morrow']);

/** The levels besides Normal. */
export const OTHER_LEVELS = ['easy', 'hard'] as const satisfies readonly Difficulty[];

/** Something for each level besides Normal. */
export type OnOtherLevels<T> = Readonly<Record<(typeof OTHER_LEVELS)[number], T>>;

const onOtherLevels = <T>(find: (level: (typeof OTHER_LEVELS)[number]) => T): OnOtherLevels<T> => ({
  easy: find('easy'),
  hard: find('hard'),
});

/** How often everything is fought. */
export const FIGHTS = { boss: 1000, wild: 300 } as const;

const STARTING_GEAR = { weapon: 'smiths-hammer', armour: 'leather-apron' } as const;

/** A boss, with how prepared the party should be when it gets there. */
export interface BossTrial {
  readonly id: string;
  /** What the fight is called when it is not about a single enemy. */
  readonly name?: string;
  /** Whether it is fought in the second edition, where everybody comes equally prepared. */
  readonly isRematch?: true;
  readonly ready: Trial;
  /** What a party may not have done that did not prepare. Each of these has to matter. */
  readonly without: readonly { readonly what: string; readonly changes: Partial<Trial> }[];
}

/** What everyone can wear after a visit to Saltwick. */
const BY_THE_SEA = {
  rowan: { weapon: 'dawnbrand', armour: 'seal-coat', shield: 'whalebone-shield' },
  wren: { weapon: 'briar-bow', armour: 'seal-coat', shield: 'round-of-oak' },
  osric: { weapon: 'whalebone-staff', armour: 'bark-mail', shield: 'round-of-oak' },
} as const;

/** What everyone can wear once the smith of Dunmarrow has been paid. */
const IN_THE_MINES = {
  rowan: { weapon: 'dawnbrand', armour: 'pit-coat', shield: 'oven-door' },
  wren: { weapon: 'crank-bow', armour: 'seal-coat', shield: 'whalebone-shield' },
  osric: { weapon: 'pit-crook', armour: 'pit-coat', shield: 'whalebone-shield' },
  tamsin: { weapon: 'copper-rod', armour: 'glassblowers-coat', shield: 'round-of-oak' },
} as const;

/** What everyone can wear after a visit to the carpet of Qadir, and from the chests of the temple. */
const IN_THE_DESERT = {
  rowan: { weapon: 'dawnbrand', armour: 'jackal-plate', shield: 'sand-buckler' },
  wren: { weapon: 'sirocco-bow', armour: 'dune-cloak', shield: 'boiler-plate' },
  osric: { weapon: 'hour-staff', armour: 'dune-cloak', shield: 'boiler-plate' },
  tamsin: { weapon: 'sun-prism', armour: 'dune-cloak', shield: 'sand-buckler' },
} as const;

/** What the smith of Frostgate sells, and what lies in the glacier. */
const IN_THE_NORTH = {
  rowan: { weapon: 'dawnbrand-noon', armour: 'rime-mail', shield: 'floe-shield' },
  wren: { weapon: 'rimewood-bow', armour: 'reindeer-coat', shield: 'floe-shield' },
  osric: { weapon: 'narwhal-staff', armour: 'reindeer-coat', shield: 'floe-shield' },
  tamsin: { weapon: 'aurora-rod', armour: 'reindeer-coat', shield: 'floe-shield' },
} as const;

/** What Hadda sells next to her hole in the ground. */
const IN_THE_MOUNTAIN = {
  rowan: { weapon: 'dawnbrand-noon', armour: 'basalt-plate', shield: 'scale-shield' },
  wren: { weapon: 'cinder-bow', armour: 'keepers-felt', shield: 'scale-shield' },
  osric: { weapon: 'keepers-crook', armour: 'keepers-felt', shield: 'scale-shield' },
  tamsin: { weapon: 'obsidian-rod', armour: 'keepers-felt', shield: 'scale-shield' },
} as const;

/** What fills the chests of the Spire, and the cart on the moor, once most of it has been paid for. */
const ON_THE_MOOR = {
  rowan: { weapon: 'dawnbrand-whole', armour: 'parade-plate', shield: 'guards-tower-shield' },
  wren: { weapon: 'quiet-longbow', armour: 'winter-greatcoat', shield: 'scale-shield' },
  osric: { weapon: 'night-watch-staff', armour: 'keepers-felt', shield: 'scale-shield' },
  tamsin: { weapon: 'candle-snuffer', armour: 'winter-greatcoat', shield: 'scale-shield' },
} as const;

/** What no gold can buy: from the First Smith, and out of the chests around her. */
const FROM_THE_FIRST_FORGE = {
  rowan: { weapon: 'dawnbrand-awake', armour: 'scorched-apron', shield: 'first-attempt', charm: 'duty-whistle' },
  wren: { weapon: 'winter-wren', armour: 'parade-plate', shield: 'guards-tower-shield', charm: 'plumb-line' },
  osric: { weapon: 'unas-walking-stick', armour: 'winter-greatcoat', shield: 'serving-lid', charm: 'leave-of-absence' },
  tamsin: { weapon: 'first-spark', armour: 'winter-greatcoat', shield: 'serving-lid', charm: 'keepers-badge' },
} as const;

/** What is in the bag of somebody who has seen the last door. */
const FOR_THE_LAST_DOOR = { 'great-potion': 7, 'strong-potion': 4, 'waking-salts': 3, salve: 3 } as const;

/** What somebody takes into the second edition who has read what is written next to the pictures. */
const FOR_THE_BOOK: Trial = {
  level: MAX_LEVEL,
  party: FROM_THE_FIRST_FORGE,
  forged: 3,
  bag: { 'great-potion': 9, 'waking-salts': 4, salve: 3, 'mana-tonic': 4 },
};

/** The last page of the book, with everybody on it. */
const LAST_PAGE = 'everybody';

const rematch = (id: string, what?: string, changes: Partial<Trial> = {}, ready: Partial<Trial> = {}): BossTrial => ({
  id: `${id}-again`,
  isRematch: true,
  ready: { ...FOR_THE_BOOK, ...ready },
  without: [
    { what: 'upgrades', changes: { forged: 0 } },
    ...(what === undefined ? [] : [{ what, changes }]),
  ],
});

/** Every boss once more, and all of them in a row. */
const REMATCH_TRIALS: readonly BossTrial[] = [
  // It thrives on potions, and salves do not agree with it.
  rematch('gnawbrand', 'the right bag', { bag: { 'great-potion': 9, 'strong-potion': 9 } }, {
    bag: { 'great-potion': 5, 'waking-salts': 4, salve: 9, 'mana-tonic': 6 },
  }),
  rematch('halvard', 'blows that break a guard', { avoid: 'breaking' }),
  rematch('mother-bramble', 'fire', { avoid: 'fire' }),
  rematch('drowned-keeper', 'an eye on the light', { isHeedless: true }),
  rematch('tallow-ghost', 'an eye on the light', { isHeedless: true }),
  rematch('ironmaw', 'blows that break plates', { avoid: 'breaking' }),
  rematch('sphinx', 'the answers', { isGuessing: true }),
  rematch('isvarra'),
  rematch('cindermaw', 'Dawnbrand', { avoid: 'piercing' }),
  rematch('morrow', 'an eye on the strongest', { isHeedless: true }),
  rematch('vezarin'),
  rematch('una', 'frost', { avoid: 'frost' }),
  rematch('nameless', 'an eye on its coats', { isHeedless: true }),
  {
    id: LAST_PAGE,
    name: 'All thirteen in a row',
    isRematch: true,
    ready: FOR_THE_BOOK,
    without: [{ what: 'upgrades', changes: { forged: 0 } }],
  },
];

/** Every boss of the game so far. */
export const BOSS_TRIALS: readonly BossTrial[] = [
  {
    id: 'gnawbrand',
    ready: {
      level: 6,
      party: { rowan: { weapon: 'iron-sword', armour: 'padded-coat', shield: 'oak-shield' } },
      bag: { 'minor-potion': 5 },
    },
    without: [{ what: 'bought gear', changes: { party: { rowan: STARTING_GEAR } } }],
  },
  {
    id: 'halvard',
    ready: {
      level: 10,
      party: { rowan: { weapon: 'steel-sword', armour: 'chain-shirt', shield: 'kite-shield' } },
      forged: 1,
      bag: { 'minor-potion': 5 },
    },
    without: [{ what: 'upgrades', changes: { forged: 0 } }],
  },
  {
    id: 'mother-bramble',
    ready: {
      level: 16,
      party: {
        rowan: { weapon: 'dawnbrand', armour: 'bark-mail', shield: 'round-of-oak' },
        wren: { weapon: 'yew-bow', armour: 'bark-mail', shield: 'round-of-oak' },
      },
      forged: 2,
      bag: { potion: 5, 'waking-salts': 1 },
    },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'fire', changes: { avoid: 'fire' } },
    ],
  },
  {
    id: 'drowned-keeper',
    ready: { level: 20, party: BY_THE_SEA, forged: 2, bag: { potion: 5, 'waking-salts': 1 } },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'an eye on the light', changes: { isHeedless: true } },
    ],
  },
  {
    id: 'tallow-ghost',
    ready: { level: 22, party: BY_THE_SEA, forged: 2, bag: { potion: 5, 'waking-salts': 1 } },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'fire', changes: { avoid: 'fire' } },
    ],
  },
  {
    id: 'ironmaw',
    ready: { level: 26, party: IN_THE_MINES, forged: 3, bag: { potion: 5, 'strong-potion': 3, 'waking-salts': 2 } },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'blows that break plates', changes: { avoid: 'breaking' } },
    ],
  },
  {
    id: 'sphinx',
    ready: { level: 31, party: IN_THE_DESERT, forged: 3, bag: { 'strong-potion': 6, 'waking-salts': 2 } },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'the answers', changes: { isGuessing: true } },
    ],
  },
  {
    id: 'isvarra',
    ready: {
      level: 36,
      party: IN_THE_NORTH,
      forged: 3,
      bag: { 'great-potion': 4, 'strong-potion': 4, 'hot-stone': 5, 'waking-salts': 2 },
    },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'anything that thaws', changes: { avoid: 'thawing' } },
    ],
  },
  {
    id: 'cindermaw-bound',
    ready: {
      level: 42,
      party: IN_THE_MOUNTAIN,
      forged: 3,
      bag: { 'great-potion': 4, 'strong-potion': 4, 'waking-salts': 2, salve: 3 },
    },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'Dawnbrand', changes: { avoid: 'piercing' } },
    ],
  },
  {
    id: 'morrow',
    ready: {
      level: 45,
      party: {
        ...IN_THE_MOUNTAIN,
        rowan: { ...IN_THE_MOUNTAIN.rowan, weapon: 'dawnbrand-whole' },
        wren: ON_THE_MOOR.wren,
      },
      forged: 3,
      bag: { 'great-potion': 5, 'strong-potion': 4, 'waking-salts': 2, salve: 3 },
    },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'an eye on the last in the row', changes: { isHeedless: true } },
    ],
  },
  {
    id: 'vezarin',
    ready: { level: 49, party: ON_THE_MOOR, forged: 3, bag: FOR_THE_LAST_DOOR },
    without: [{ what: 'upgrades', changes: { forged: 0 } }],
  },
  {
    id: 'vezarin-last',
    ready: { level: 49, party: ON_THE_MOOR, forged: 3, bag: FOR_THE_LAST_DOOR },
    without: [{ what: 'upgrades', changes: { forged: 0 } }],
  },
  {
    id: 'vezarin-alone',
    ready: { level: 49, party: ON_THE_MOOR, forged: 3, bag: FOR_THE_LAST_DOOR },
    without: [
      { what: 'upgrades', changes: { forged: 0 } },
      { what: 'the dragon', changes: { isAlone: true } },
    ],
  },
  {
    id: 'una',
    ready: {
      level: 52,
      party: {
        ...ON_THE_MOOR,
        rowan: { ...ON_THE_MOOR.rowan, armour: 'scorched-apron' },
        osric: { ...ON_THE_MOOR.osric, shield: 'first-attempt' },
      },
      forged: 3,
      bag: FOR_THE_LAST_DOOR,
    },
    without: [{ what: 'upgrades', changes: { forged: 0 } }],
  },
  {
    id: 'nameless',
    ready: { level: 60, party: FROM_THE_FIRST_FORGE, forged: 3, bag: { 'great-potion': 9, 'waking-salts': 4, salve: 3 } },
    without: [{ what: 'upgrades', changes: { forged: 0 } }],
  },
  ...REMATCH_TRIALS,
];

/** What everyone still wears on the first day in the north. */
const FROM_THE_TEMPLE = {
  ...IN_THE_DESERT,
  rowan: { ...IN_THE_DESERT.rowan, weapon: 'dawnbrand-noon' },
} as const;

/** What Rowan and Wren wear when they meet. */
const TOGETHER = {
  rowan: { weapon: 'dawnbrand', armour: 'guards-plate', shield: 'kite-shield' },
  wren: { weapon: 'hunters-bow', armour: 'rangers-cloak' },
} as const;

/** Every area with wild creatures, with how strong the party is when it first gets there. */
export const ZONE_TRIALS: readonly { readonly id: string; readonly ready: Trial }[] = [
  { id: 'mill-cellar', ready: { level: 2, party: { rowan: STARTING_GEAR }, bag: {} } },
  {
    id: 'old-barrow',
    ready: {
      level: 4,
      party: { rowan: { weapon: 'boar-spear', armour: 'leather-apron', shield: 'pot-lid' } },
      bag: {},
    },
  },
  ...['vale-meadows', 'vale-woods', 'vale-hills', 'vale-fields'].map((id) => ({
    id,
    ready: {
      level: 7,
      party: { rowan: { weapon: 'iron-sword', armour: 'padded-coat', shield: 'oak-shield' } },
      bag: {},
    },
  })),
  {
    id: 'undercroft-upper',
    ready: {
      level: 8,
      party: { rowan: { weapon: 'iron-sword', armour: 'padded-coat', shield: 'oak-shield' } },
      forged: 1,
      bag: {},
    },
  },
  {
    id: 'undercroft-lower',
    ready: {
      level: 9,
      party: { rowan: { weapon: 'steel-sword', armour: 'chain-shirt', shield: 'oak-shield' } },
      bag: {},
    },
  },
  { id: 'thornwood', ready: { level: 12, party: TOGETHER, forged: 1, bag: {} } },
  { id: 'thornwood-deep', ready: { level: 13, party: TOGETHER, forged: 1, bag: {} } },
  ...['hollow-oak', 'oak-roots'].map((id, floor) => ({
    id,
    ready: {
      level: 14 + floor,
      party: {
        rowan: { weapon: 'dawnbrand', armour: 'bark-mail', shield: 'kite-shield' },
        wren: { weapon: 'yew-bow', armour: 'bark-mail' },
      },
      forged: 1,
      bag: {},
    },
  })),
  {
    id: 'grey-coast',
    ready: {
      level: 17,
      party: {
        rowan: { weapon: 'dawnbrand', armour: 'bark-mail', shield: 'round-of-oak' },
        wren: { weapon: 'briar-bow', armour: 'bark-mail', shield: 'round-of-oak' },
      },
      forged: 2,
      bag: {},
    },
  },
  ...['lighthouse', 'lighthouse-stair'].map((id, floor) => ({
    id,
    ready: {
      level: 17 + floor,
      party: {
        rowan: { weapon: 'dawnbrand', armour: 'bark-mail', shield: 'round-of-oak' },
        wren: { weapon: 'briar-bow', armour: 'bark-mail', shield: 'round-of-oak' },
        osric: { weapon: 'whalebone-staff', armour: 'rangers-cloak' },
      },
      forged: 2,
      bag: {},
    },
  })),
  ...['grey-sound', 'islands'].map((id) => ({
    id,
    ready: { level: 20, party: BY_THE_SEA, forged: 2, bag: {} },
  })),
  ...['mine-upper', 'mine-junction', 'mine-deep'].map((id, floor) => ({
    id,
    ready: {
      level: 23 + floor,
      party: { ...BY_THE_SEA, tamsin: { weapon: 'glass-rod', armour: 'glassblowers-coat' } },
      forged: 2,
      bag: {},
    },
  })),
  ...['long-sand', 'glass-sea', 'qasr-upper', 'qasr-lower'].map((id, part) => ({
    id,
    ready: { level: 29 + part, party: IN_THE_MINES, forged: 3, bag: {} },
  })),
  ...['north-sea', 'snowfield', 'glacier-upper', 'glacier-lower'].map((id, part) => ({
    id,
    ready: { level: 33 + part, party: FROM_THE_TEMPLE, forged: 3, bag: {} },
  })),
  ...['ash-pass', 'ash-slopes', 'peak-upper', 'peak-lower'].map((id, part) => ({
    id,
    ready: { level: 37 + part, party: IN_THE_NORTH, forged: 3, bag: {} },
  })),
  ...['forge-upper', 'forge-lower'].map((id) => ({
    id,
    ready: { level: 50, party: ON_THE_MOOR, forged: 3, bag: {} },
  })),
  ...['moor', 'spire-lower', 'spire-upper'].map((id, part) => ({
    id,
    ready: { level: 44 + 2 * part, party: IN_THE_MOUNTAIN, forged: 3, bag: {} },
  })),
];

/** How the fights against a boss go for a prepared party, one that is not, and a strong one. */
export interface BossOutlook extends Omit<BossTrial, 'without'> {
  readonly asPlanned: Outlook;
  /** How it goes without each of the things that a party should have done. */
  readonly unprepared: readonly { readonly what: string; readonly outlook: Outlook }[];
  /** How it goes some levels later, or null if there are none. */
  readonly stronger: Outlook | null;
  /** How both go when the enemies hit less or more hard. */
  readonly elsewhere: OnOtherLevels<Pick<BossOutlook, 'asPlanned' | 'stronger'>>;
}

/** How the fights against one group of wild creatures go. */
export interface WildOutlook {
  readonly id: string;
  readonly ready: Trial;
  readonly foes: readonly string[];
  readonly outlook: Outlook;
  readonly elsewhere: OnOtherLevels<Outlook>;
}

/** Everything there is to know about how hard the game is. */
export interface Balance {
  readonly bosses: readonly BossOutlook[];
  readonly wild: readonly WildOutlook[];
}

/** The battle against a boss, as the story sets it up. */
export function formationOf(content: Content, bossId: string): Formation {
  for (const script of Object.values(content.scripts)) {
    for (const line of script) {
      // A row begins with one of the others, so it goes by a name of its own.
      if (line.op === 'battle' && (line.more === undefined ? line.foes.includes(bossId) : bossId === LAST_PAGE)) {
        const { foes, background, helper, more, share } = line;
        return { foes, background, canFlee: false, ...(helper && { helper }), ...(more && { more }), ...(share && { share }) };
      }
    }
  }
  throw new Error(`No script leads to a battle against "${bossId}"`);
}

/** Which fights to weigh. All of them take a while. */
export interface Trials {
  readonly bosses: readonly BossTrial[];
  readonly zones: typeof ZONE_TRIALS;
}

/** Fights every battle of the game many times over, or only some of them. */
export function weigh(
  content: Content,
  fights: { readonly boss: number; readonly wild: number },
  { bosses, zones }: Trials = { bosses: BOSS_TRIALS, zones: ZONE_TRIALS },
): Balance {
  return {
    bosses: bosses.map(({ without, ...boss }) => {
      const { id, ready } = boss;
      const formation = formationOf(content, id);
      const go = (changes: Partial<Trial>): Outlook =>
        outlook(content, { ...ready, ...changes }, formation, fights.boss);
      const goBoth = (changes: Partial<Trial>): Pick<BossOutlook, 'asPlanned' | 'stronger'> => ({
        asPlanned: go(changes),
        stronger:
          ready.level >= MAX_LEVEL ? null : go({ ...changes, level: ready.level + TARGETS.extraLevels }),
      });
      return {
        ...boss,
        ...goBoth({}),
        unprepared: without.map(({ what, changes }) => ({ what, outlook: go(changes) })),
        elsewhere: onOtherLevels((difficulty) => goBoth({ difficulty })),
      };
    }),
    wild: zones.flatMap(({ id, ready }) => {
      const { groups, background } = lookup(content.zones, id, 'zone');
      return groups.map(({ foes }) => {
        const go = (changes: Partial<Trial>): Outlook =>
          outlook(content, { ...ready, ...changes }, { foes, background, canFlee: true }, fights.wild);
        return { id, ready, foes, outlook: go({}), elsewhere: onOtherLevels((difficulty) => go({ difficulty })) };
      });
    }),
  };
}

/** A share as people write it. */
export const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** Where Easy and Hard are not what they should be. */
const complaintsElsewhere = ({ bosses, wild }: Balance): readonly string[] =>
  OTHER_LEVELS.flatMap((level) => {
    const targets = TARGETS.levels[level];
    const problems: string[] = [];
    for (const boss of bosses) {
      const { id } = boss;
      const { asPlanned, stronger } = boss.elsewhere[level];
      const isUneven = level === 'hard' && UNEVEN.has(id);
      const { least, most } = stronger === null ? targets.hardest : targets.boss;
      if (asPlanned.won < least || (asPlanned.won > most && !isUneven)) {
        problems.push(`${id}: won ${percent(asPlanned.won)} on ${level}, not ${percent(least)} to ${percent(most)}`);
      }
      const measured = (one: Pick<BossOutlook, 'asPlanned' | 'stronger'>): number =>
        isUneven && one.stronger !== null ? one.stronger.won : one.asPlanned.won;
      const gain = measured(boss.elsewhere[level]) - measured(boss);
      if (level === 'easy' ? gain <= 0 : gain >= 0) {
        problems.push(`${id}: no ${level === 'easy' ? 'easier' : 'harder'} on ${level}`);
      }
      if (stronger !== null && stronger.won < targets.strong) {
        problems.push(`${id}: a strong party still wins only ${percent(stronger.won)} on ${level}`);
      }
    }
    for (const { id, foes, elsewhere } of wild) {
      if (elsewhere[level].won < targets.wild) {
        problems.push(`${id}, ${foes.join(' + ')}: won only ${percent(elsewhere[level].won)} on ${level}`);
      }
    }
    return problems;
  });

/** Where the game is harder or easier than it should be. Empty when all is well. */
export function complaints(balance: Balance): readonly string[] {
  const { bosses, wild } = balance;
  const problems: string[] = [];
  for (const { id, asPlanned, unprepared, stronger } of bosses) {
    const { least, most } = stronger === null ? TARGETS.hardest : TARGETS.boss;
    if (asPlanned.won < least || asPlanned.won > most) {
      problems.push(`${id}: won ${percent(asPlanned.won)}, not ${percent(least)} to ${percent(most)}`);
    }
    for (const { what, outlook: seen } of unprepared) {
      if (seen.won > asPlanned.won - TARGETS.gearIsWorth) {
        problems.push(`${id}: ${what} makes too little difference (${percent(seen.won)} without)`);
      }
    }
    if (stronger !== null && stronger.won < TARGETS.strong) {
      problems.push(`${id}: a strong party still wins only ${percent(stronger.won)}`);
    }
  }
  for (const { id, foes, outlook: seen } of wild) {
    const who = `${id}, ${foes.join(' + ')}`;
    if (seen.won < TARGETS.wild.least) {
      problems.push(`${who}: won only ${percent(seen.won)}`);
    }
    if (seen.hurt > TARGETS.wild.mostHurt) {
      problems.push(`${who}: a victory costs ${percent(seen.hurt)} of all health`);
    }
  }
  return [...problems, ...complaintsElsewhere(balance)];
}
