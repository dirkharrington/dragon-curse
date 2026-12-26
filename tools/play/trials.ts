import type { Formation } from '../../src/core/battle/battle';
import type { Content } from '../../src/core/state/state';
import { lookup } from '../../src/core/state/lookup';
import { outlook, type Outlook, type Trial } from './balance';

/** What every fight should be like. */
export const TARGETS = {
  /** A boss, for a party that is as strong as it should be by then. */
  boss: { least: 0.6, most: 0.85 },
  /** How much less often the boss is beaten without any bought gear. */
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

/** Every boss, with how prepared the party should be when it gets there. */
export const BOSS_TRIALS: readonly { readonly id: string; readonly ready: Trial }[] = [
  {
    id: 'gnawbrand',
    ready: {
      level: 6,
      gear: { weapon: 'iron-sword', armour: 'padded-coat', shield: 'oak-shield' },
      bag: { 'minor-potion': 5 },
    },
  },
];

/** Every area with wild creatures, with how strong the party is when it first gets there. */
export const ZONE_TRIALS: readonly { readonly id: string; readonly ready: Trial }[] = [
  { id: 'mill-cellar', ready: { level: 2, gear: STARTING_GEAR, bag: {} } },
  {
    id: 'old-barrow',
    ready: {
      level: 4,
      gear: { weapon: 'boar-spear', armour: 'leather-apron', shield: 'pot-lid' },
      bag: {},
    },
  },
];

/** How the fights against a boss go for a prepared party, one without bought gear, and a strong one. */
export interface BossOutlook {
  readonly id: string;
  readonly ready: Trial;
  readonly asPlanned: Outlook;
  readonly withoutGear: Outlook;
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

/** What the heroes wear before they have bought or found anything. */
const startingGear = (content: Content): Trial['gear'] =>
  lookup(content.heroes, content.startingParty[0] as string, 'hero').gear;

/** Fights every battle of the game many times over. */
export function weigh(content: Content, fights: { readonly boss: number; readonly wild: number }): Balance {
  return {
    bosses: BOSS_TRIALS.map(({ id, ready }) => {
      const formation = formationOf(content, id);
      const go = (changes: Partial<Trial>): Outlook =>
        outlook(content, { ...ready, ...changes }, formation, fights.boss);
      return {
        id,
        ready,
        asPlanned: go({}),
        withoutGear: go({ gear: startingGear(content) }),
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
  for (const { id, asPlanned, withoutGear, stronger } of bosses) {
    const { least, most } = TARGETS.boss;
    if (asPlanned.won < least || asPlanned.won > most) {
      problems.push(`${id}: won ${percent(asPlanned.won)}, not ${percent(least)} to ${percent(most)}`);
    }
    if (withoutGear.won > asPlanned.won - TARGETS.gearIsWorth) {
      problems.push(`${id}: gear makes too little difference (${percent(withoutGear.won)} without it)`);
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
