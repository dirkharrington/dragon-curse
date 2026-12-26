import type { Formation } from '../../src/core/battle/battle';
import type { Content } from '../../src/core/state/state';
import { lookup } from '../../src/core/state/lookup';
import { outlook, type Outlook, type Trial } from './balance';

/** What every fight should be like. */
export const TARGETS = {
  /** A boss, for a party that is as strong as it should be by then. */
  boss: { least: 0.6, most: 0.85 },
  /** How much less often the boss is beaten by a party that did not prepare. */
  gearIsWorth: 0.2,
  /** A boss, for a party that is `extraLevels` stronger than that. */
  strong: 0.95,
  extraLevels: 5,
  /** Wild creatures. */
  wild: { least: 0.95, mostHurt: 0.6 },
} as const;

/** How often everything is fought. */
export const FIGHTS = { boss: 1000, wild: 300 } as const;

const STARTING_GEAR = { weapon: 'smiths-hammer', armour: 'leather-apron' } as const;

/** A boss, with how prepared the party should be when it gets there. */
export interface BossTrial {
  readonly id: string;
  readonly ready: Trial;
  /** What a party has not done that did not prepare. */
  readonly without: { readonly what: string; readonly changes: Partial<Trial> };
}

/** Every boss of the game so far. */
export const BOSS_TRIALS: readonly BossTrial[] = [
  {
    id: 'gnawbrand',
    ready: {
      level: 6,
      party: { rowan: { weapon: 'iron-sword', armour: 'padded-coat', shield: 'oak-shield' } },
      bag: { 'minor-potion': 5 },
    },
    without: { what: 'bought gear', changes: { party: { rowan: STARTING_GEAR } } },
  },
  {
    id: 'halvard',
    ready: {
      level: 10,
      party: { rowan: { weapon: 'steel-sword', armour: 'chain-shirt', shield: 'kite-shield' } },
      forged: 1,
      bag: { 'minor-potion': 5 },
    },
    without: { what: 'upgrades', changes: { forged: 0 } },
  },
];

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
];

/** How the fights against a boss go for a prepared party, one that is not, and a strong one. */
export interface BossOutlook extends Omit<BossTrial, 'without'> {
  /** What the unprepared party has not done. */
  readonly without: string;
  readonly asPlanned: Outlook;
  readonly unprepared: Outlook;
  readonly stronger: Outlook;
}

/** How the fights against one group of wild creatures go. */
export interface WildOutlook {
  readonly id: string;
  readonly ready: Trial;
  readonly foes: readonly string[];
  readonly outlook: Outlook;
}

/** Everything there is to know about how hard the game is. */
export interface Balance {
  readonly bosses: readonly BossOutlook[];
  readonly wild: readonly WildOutlook[];
}

/** The battle against a boss, as the story sets it up. */
function formationOf(content: Content, bossId: string): Formation {
  for (const script of Object.values(content.scripts)) {
    for (const line of script) {
      if (line.op === 'battle' && line.foes.includes(bossId)) {
        return { foes: line.foes, background: line.background, canFlee: false };
      }
    }
  }
  throw new Error(`No script leads to a battle against "${bossId}"`);
}

/** Fights every battle of the game many times over. */
export function weigh(content: Content, fights: { readonly boss: number; readonly wild: number }): Balance {
  return {
    bosses: BOSS_TRIALS.map(({ id, ready, without }) => {
      const formation = formationOf(content, id);
      const go = (changes: Partial<Trial>): Outlook =>
        outlook(content, { ...ready, ...changes }, formation, fights.boss);
      return {
        id,
        ready,
        without: without.what,
        asPlanned: go({}),
        unprepared: go(without.changes),
        stronger: go({ level: ready.level + TARGETS.extraLevels }),
      };
    }),
    wild: ZONE_TRIALS.flatMap(({ id, ready }) => {
      const { groups, background } = lookup(content.zones, id, 'zone');
      return groups.map(({ foes }) => ({
        id,
        ready,
        foes,
        outlook: outlook(content, ready, { foes, background, canFlee: true }, fights.wild),
      }));
    }),
  };
}

/** A share as people write it. */
export const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** Where the game is harder or easier than it should be. Empty when all is well. */
export function complaints({ bosses, wild }: Balance): readonly string[] {
  const problems: string[] = [];
  for (const { id, without, asPlanned, unprepared, stronger } of bosses) {
    const { least, most } = TARGETS.boss;
    if (asPlanned.won < least || asPlanned.won > most) {
      problems.push(`${id}: won ${percent(asPlanned.won)}, not ${percent(least)} to ${percent(most)}`);
    }
    if (unprepared.won > asPlanned.won - TARGETS.gearIsWorth) {
      problems.push(`${id}: ${without} makes too little difference (${percent(unprepared.won)} without)`);
    }
    if (stronger.won < TARGETS.strong) {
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
  return problems;
}
