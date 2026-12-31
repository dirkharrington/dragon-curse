import { describe, expect, it } from 'vitest';

import { progressOf } from '../../src/core/awards/awards';
import { SHORT_FIGHT } from '../../src/core/awards/feats';
import type { Order } from '../../src/core/battle/battle';
import { GEAR_SLOTS, MAX_LEVEL, powerOf, xpForLevel, type Hero } from '../../src/core/party/hero';
import { isForgeOpen } from '../../src/core/forge/forge';
import { isFree, type GameState } from '../../src/core/state/state';
import { AwardShelf } from '../../src/game/presenters/awards';
import { Session } from '../../src/game/presenters/session';
import { buildContent } from '../../tools/content/build';
import { outlook } from '../../tools/play/balance';
import { Robot } from '../../tools/play/robot';
import { DAY_AFTER, follow, type Stop } from '../../tools/play/routes';
import { replyTo } from '../../tools/play/tactics';
import { BOSS_TRIALS, formationOf } from '../../tools/play/trials';
import { errandFor } from '../../tools/play/way';
import { ATTACK_FIRST, drink, GUARD_UP } from '../helpers/battle';
import { atTheLastDoor, kept, withTheName } from '../helpers/spire';

const content = buildContent();
const { awards, travel } = content;

/** Somebody who has seen and found everything, and is as strong as anybody can be. */
const END = kept(content, 'version-1-5-secrets');
const isKnownAs = (id: string) => (one: { readonly id: string }): boolean => one.id === id;

/** The same game without some of its flags. */
const without = (state: GameState, ...flags: readonly string[]): GameState => ({
  ...state,
  flags: Object.fromEntries(Object.entries(state.flags).filter(([flag]) => !flags.includes(flag))),
});
/** The same game, but beside a shrine. */
const at = (state: GameState, placeId: string): GameState => {
  const place = travel.find(isKnownAs(placeId));
  if (place === undefined) {
    throw new Error(`There is no shrine "${placeId}"`);
  }
  return { ...state, position: place.to, shrine: place.to };
};
const fresh = (state: GameState, change: (hero: Hero) => Partial<Hero> = () => ({})): GameState => ({
  ...state,
  party: state.party.map((hero) => {
    const { maxHp, maxMp } = powerOf(content, hero);
    return { ...hero, hp: maxHp, mp: maxMp, ...change(hero) };
  }),
});

/** A game that somebody looks on at, with everything on the shelf that it has proven already. */
const watching = (state: GameState): Session => {
  const awardsBefore = new AwardShelf(content);
  awardsBefore.add({ state, seconds: 0, savedAt: 0 });
  return new Session(content, state, 0, awardsBefore);
};
/** Plays on by the robot, and then the same once more while somebody looks on. */
const wonOnTheWay = (before: GameState, stops: readonly Stop[]): readonly string[] => {
  const robot = new Robot(content, before);
  follow(robot, { stops });
  const session = watching(before);
  for (const command of robot.log) {
    session.do(command);
  }
  // Whoever looks on changes nothing.
  expect(session.state).toEqual(robot.state);
  return session.awards.won;
};

/** Walks up to somebody, and says yes to everything until there is a fight, or nothing more to say. */
const meet = (session: Session, id: string, isEnough = (state: GameState): boolean => isFree(state)): Session => {
  const { way, facing } = errandFor(content, session.state, id);
  for (const direction of way) {
    session.do({ type: 'move', direction, encounterRate: 0 });
  }
  if (facing !== null && session.state.position.facing !== facing) {
    session.do({ type: 'move', direction: facing, encounterRate: 0 });
  }
  session.do({ type: 'interact' });
  while (session.state.battle === null && !isEnough(session.state)) {
    // Whatever is not asked cannot be chosen, and whatever is asked cannot be passed over.
    session.do({ type: 'choose', option: 0 });
    session.do({ type: isEnough(session.state) ? 'interact' : 'continue' });
  }
  return session;
};
const all = ({ state }: Session, order: Order): readonly Order[] => state.party.map(() => order);
const fight = (session: Session, orders: readonly Order[] = all(session, ATTACK_FIRST)): Session => {
  session.do({ type: 'fight', orders });
  return session;
};
const toTheEnd = (session: Session, order: Order = ATTACK_FIRST): Session => {
  while (session.state.battle !== null) {
    fight(session, all(session, order));
  }
  return session;
};
/** Goes up and down in the grass until something comes. */
const prowl = (session: Session): Session => {
  while (session.state.battle === null) {
    session.do({ type: 'move', direction: 'left' });
    session.do({ type: 'move', direction: 'right' });
  }
  return session;
};
/** Wolves, goats and crows live here. */
const inTheGrass = (state: GameState): GameState =>
  fresh({ ...state, position: { mapId: 'vale', x: 21, y: 3, facing: 'left' } });

const secretsBut = (count: number, last: string): GameState =>
  without(
    END,
    last,
    ...content.secrets.map(({ found }) => found).filter((flag) => flag !== last).slice(count - 1),
  );
const questsBut = (count: number): GameState => {
  const done = content.quests.filter(({ id }) => id !== 'cough').flatMap((quest) => quest.done.map(({ flag }) => flag));
  return { ...without(END, 'ulf-well', ...done.slice(count - 1)), bag: { ...END.bag, 'snow-honey': 1 } };
};
const TO_ULF: readonly Stop[] = [{ travel: 'frostgate' }, { buy: 'bitterroot', enough: 1, at: 'birna' }, { visit: 'ulf' }];
const AT_THE_SMITHY: readonly Stop[] = [{ travel: 'hearthmere' }, { visit: 'ember-behind-smithy' }];
const inTheSpire = (route: string): GameState => without(atTheLastDoor(content, route), 'saw-an-ending', 'seen-tune', 'seen-name');
/** Everything that is worn has got as far, and there is enough of everything for more. */
const forged = (level: number): GameState => ({
  ...END,
  gold: 999_999,
  bag: Object.fromEntries(Object.values(content.items).filter(({ kind }) => kind === 'material').map(({ id }) => [id, 99])),
  armoury: [],
  party: END.party.map((hero) => {
    const pieces = GEAR_SLOTS.map((slot) => [slot, hero.gear[slot] && { ...hero.gear[slot], level, temper: null }]);
    return { ...hero, gear: Object.fromEntries(pieces) as Hero['gear'] };
  }),
});
const TO_THE_FORGE: readonly Stop[] = [{ travel: 'frostgate' }, { visit: 'gyda' }];

const met = (count: number): GameState => {
  const others = Object.values(content.enemies).filter(({ id, isListed }) => isListed && id !== 'hedge-wolf');
  return inTheGrass({ ...END, beaten: Object.fromEntries(others.slice(0, count - 1).map(({ id }) => [id, 1])) });
};
const chapterOver = (name: string, chapter: number, ...flags: readonly string[]): GameState => ({
  ...without(kept(content, name), ...flags),
  chapter,
});
const inTheBook = (...flags: readonly string[]): GameState => {
  const marks = content.rematches.map(({ won }) => [won, true] as const);
  const state = kept(content, 'release-1-secrets');
  return without({ ...state, flags: { ...state.flags, ...Object.fromEntries(marks) } }, ...flags);
};
const plate = (id: string): readonly Stop[] => [
  { visit: 'open-book' },
  { until: `mark-${id}`, stops: [{ visit: `plate-${id}` }] },
];
const summit = (answer?: string): readonly Stop[] => [
  { visit: 'summit-0', ...(answer === undefined ? {} : { answer }) },
  ...DAY_AFTER,
];

/** Beats whatever comes in the grass, until something has come of it. */
const hunt = (session: Session): void => {
  const { won } = session.awards;
  while (session.awards.won.length === won.length) {
    toTheEnd(prowl(session));
  }
};

type Way = readonly Stop[] | ((session: Session) => void);

/** For everything that a game proves by itself: a game in which only the last bit is missing, and that bit. */
const LAST_BIT: Readonly<Record<string, readonly [GameState, Way]>> = {
  'chapter-1': [chapterOver('milestone-3-story', 1, 'chapter-two'), [{ visit: 'far-bank' }]],
  'chapter-2': [chapterOver('chapter-2-story', 2, 'chapter-three'), [{ visit: 'coast-road' }]],
  'chapter-3': [chapterOver('chapter-3-story', 3, 'chapter-four'), [{ visit: 'dunmarrow-gate' }, { visit: 'first-numbers' }]],
  'chapter-4': [chapterOver('chapter-4-story', 4), [{ visit: 'tarn-aboard' }]],
  'chapter-5': [chapterOver('chapter-5-story', 5), [{ visit: 'pass-1' }]],
  'chapter-6': [chapterOver('chapter-6-story', 6), [{ visit: 'scree-left' }, { visit: 'moor-shrine' }]],
  'chapter-7': [inTheSpire('secrets'), [{ visit: 'last-door-0' }, ...summit('Say nothing')]],
  'by-ear': [inTheSpire('secrets'), [{ visit: 'last-door-0' }, ...summit('Say nothing')]],
  'by-name': [without(withTheName(content), 'saw-an-ending', 'seen-tune', 'seen-name'), summit()],
  'secrets-10': [secretsBut(10, 'ember-behind-smithy'), AT_THE_SMITHY],
  'secrets-25': [secretsBut(25, 'ember-behind-smithy'), AT_THE_SMITHY],
  'secrets-all': [secretsBut(content.secrets.length, 'ember-behind-smithy'), AT_THE_SMITHY],
  letters: [{ ...without(END, 'fragment-isvarra'), bag: { ...END.bag, 'name-letter': 6 } }, [{ travel: 'frostgate' }, { visit: 'isvarra-home' }]],
  'quests-10': [questsBut(10), TO_ULF],
  'quests-all': [questsBut(content.quests.length), TO_ULF],
  'creatures-half': [met(38), hunt],
  'creatures-all': [met(76), hunt],
  places: [
    { ...END, seen: Object.fromEntries(Object.entries(END.seen).filter(([id]) => id !== 'hearthmere').slice(-49)) },
    [{ travel: 'hearthmere' }],
  ],
  'finished-one': [forged(4), TO_THE_FORGE],
  'finished-all': [forged(4), TO_THE_FORGE],
  tempered: [
    at(forged(4), 'frostgate'),
    (session) => {
      meet(session, 'gyda', (state) => isForgeOpen(content, state));
      session.do({ type: 'temper', place: { hero: 0, slot: 'weapon' }, temper: 'keen' });
    },
  ],
  recipes: [without(END, 'recipe-echo'), [{ travel: 'glacier-two' }, { visit: 'echo-wall' }, { visit: 'recipe-echo' }]],
  level: [inTheGrass({ ...END, party: END.party.map((hero) => ({ ...hero, xp: xpForLevel(MAX_LEVEL) - 1 })) }), hunt],
  uninvited: [without(END, 'beat-una'), [{ travel: 'forge-fire' }, { visit: 'una' }]],
  plates: [inTheBook('mark-gnawbrand', 'mark-everybody'), plate('gnawbrand')],
  'cover-to-cover': [inTheBook('mark-everybody'), plate('everybody')],
  gold: [inTheGrass({ ...END, gold: 24_999 }), hunt],
  steps: [inTheGrass({ ...END, steps: 9_999 }), (session) => session.do({ type: 'move', direction: 'left' })],
  beaten: [inTheGrass({ ...END, beaten: { 'hedge-wolf': 499 } }), hunt],
  wished: [without(END, 'wished'), [{ travel: 'hearthmere' }, { visit: 'well' }]],
  cabbages: [without(END, 'heard-cabbages'), [{ travel: 'peak-two' }, { visit: 'pipe-1' }]],
};
/** Of these a game may be any number short, because one piece of work brings them all. */
const MANY_AT_ONCE = ['finished-all'];

/** Somebody in front of a boss from the beginning of the story, long after its end. */
const before = (id: string, place: string, flag: string, state = END): Session =>
  meet(watching(fresh(at(without(state, flag), place))), id);
const beforeTheRat = (state = END): Session => before('gnawbrand', 'old-barrow', 'beat-gnawbrand', state);
/** The strongest would be done with her before she has asked anything, so they wait for it. */
const beforeTheSphinx = (): Session => {
  const session = before('sphinx-2', 'qasr-lower', 'beat-sphinx');
  while (session.state.battle?.riddle === null) {
    fight(session, all(session, GUARD_UP));
  }
  return session;
};
/** Fights like the robot does, which knows the answer to every riddle, and may be told to get some of them wrong. */
const cleverly = (session: Session, wrongAnswers = 0): Session => {
  for (let wrong = wrongAnswers; session.state.battle !== null; ) {
    const reply = replyTo(content, session.state);
    const isWrong = reply.type === 'answer' && wrong > 0;
    session.do(isWrong ? { ...reply, option: (reply.option + 1) % 2 } : reply);
    wrong -= Number(isWrong);
  }
  return session;
};
const grass = (state = END): Session => watching(inTheGrass(state));
/** In the grass in front of a certain number of creatures. */
const facing = (count: number): Session => {
  const session = prowl(grass());
  while (session.state.battle?.foes.length !== count) {
    toTheEnd(session);
    prowl(session);
  }
  return session;
};
const run = (session: Session): Session => {
  while (session.state.battle !== null) {
    session.do({ type: 'flee' });
  }
  return session;
};
const emptyHanded = (state: GameState, heroes: number): GameState => ({
  ...state,
  party: state.party.map((hero, index) => (index < heroes ? { ...hero, gear: { ...hero.gear, weapon: null } } : hero)),
});
const barelyAlive = (state: GameState): GameState => ({ ...state, party: state.party.map((hero) => ({ ...hero, hp: 1 })) });
const waited = (session: Session, rounds: number): Session => {
  for (let round = 0; round < rounds; round += 1) {
    fight(session, all(session, GUARD_UP));
  }
  return session;
};
const potion = 'great-potion';
const withPotions = (state = END): GameState => ({ ...state, bag: { ...state.bag, [potion]: 5 } });

/** How often the quickest of some bosses is beaten in few enough rounds by a party that nobody told to hurry. */
const shortest = (isRematch: boolean): number =>
  Math.max(
    ...BOSS_TRIALS.filter((boss) => (boss.isRematch ?? false) === isRematch).map(
      ({ id, ready }) => outlook(content, ready, formationOf(content, id), 100).short,
    ),
  );

/** For everything that has to be seen: how it is done, and how somebody just fails to do it. */
const FEATS: Readonly<Record<string, readonly [won: () => Session, missed: () => Session]>> = {
  'nobody-fell': [
    () => toTheEnd(beforeTheRat()),
    () => {
      const session = beforeTheRat(END);
      const weak = barelyAlive(session.state);
      const other = before('gnawbrand', 'old-barrow', 'beat-gnawbrand', weak);
      return toTheEnd(other);
    },
  ],
  'bag-shut': [
    () => toTheEnd(beforeTheRat()),
    () => toTheEnd(fight(beforeTheRat(withPotions()), [drink(potion), GUARD_UP, GUARD_UP, GUARD_UP])),
  ],
  'short-fight': [
    () => toTheEnd(waited(beforeTheRat(), SHORT_FIGHT - 1)),
    () => toTheEnd(waited(beforeTheRat(), SHORT_FIGHT)),
  ],
  'no-wrong-answer': [
    () => cleverly(beforeTheSphinx()),
    () => cleverly(beforeTheSphinx(), 1),
  ],
  'ran-from-one': [() => run(facing(1)), () => run(facing(2))],
  'was-beaten': [
    () => toTheEnd(prowl(watching(barelyAlive(inTheGrass(END)))), GUARD_UP),
    () => toTheEnd(prowl(watching(barelyAlive(inTheGrass(END))))),
  ],
  'wide-awake': [
    () => meet(watching(fresh(at(END, 'hearthmere'))), 'hesper'),
    () => meet(watching(fresh(at(END, 'hearthmere'), ({ hp }) => ({ hp: hp - 1 }))), 'hesper'),
  ],
  'needless-potion': [
    () => {
      const session = watching(fresh(withPotions()));
      session.do({ type: 'useItem', itemId: potion, target: 0 });
      return session;
    },
    () => {
      const session = watching(fresh(withPotions(), ({ id }) => (id === 'rowan' ? { hp: 1 } : {})));
      session.do({ type: 'useItem', itemId: potion, target: 0 });
      return session;
    },
  ],
  'bare-hands': [
    () => toTheEnd(prowl(grass(emptyHanded(END, 4)))),
    () => toTheEnd(prowl(grass(emptyHanded(END, 3)))),
  ],
};

describe('the forty awards', () => {
  it('are forty, and four of them only give a hint', () => {
    expect(awards).toHaveLength(40);
    expect(new Set(awards.map(({ name }) => name)).size).toBe(40);
    expect(awards.filter(({ hint }) => hint !== undefined)).toHaveLength(4);
  });

  it('stop the game only for the twelve that are worth it', () => {
    expect(awards.filter(({ isGrand }) => isGrand).map(({ id }) => id)).toEqual([
      ...[1, 2, 3, 4, 5, 6, 7].map((number) => `chapter-${number}`),
      'by-ear',
      'by-name',
      'secrets-all',
      'quests-all',
      'creatures-all',
    ]);
  });

  it('can all be won, and each of them has a test', () => {
    expect([...Object.keys(LAST_BIT), ...Object.keys(FEATS)].sort()).toEqual(awards.map(({ id }) => id).sort());
  });

  it.each(Object.keys(LAST_BIT))('%s comes with the last bit, and not before it', { timeout: 120_000 }, (id) => {
    const [state, way] = LAST_BIT[id] as (typeof LAST_BIT)[string];
    const award = awards.find(isKnownAs(id)) as (typeof awards)[number];
    const { have, want } = progressOf(content, state, award.proof);
    expect(have).toBe(MANY_AT_ONCE.includes(id) ? 0 : want - 1);
    if (typeof way === 'function') {
      const session = watching(state);
      way(session);
      expect(session.awards.won).toContain(id);
    } else {
      expect(wonOnTheWay(state, way)).toContain(id);
    }
  });

  it.each(Object.keys(FEATS))('%s goes to whoever does it, and not to somebody who just fails', { timeout: 60_000 }, (id) => {
    const [won, missed] = FEATS[id] as (typeof FEATS)[string];
    expect(won().awards.won).toContain(id);
    const { state, awards: shelf } = missed();
    expect(shelf.won).not.toContain(id);
    // Whoever just fails has not lost, which would be too easy.
    expect(shelf.won).not.toContain('was-beaten');
    expect(state.battle).toBeNull();
  });

  it('ask for a short fight that every fifth party manages, in the story and again after it', () => {
    for (const share of [shortest(false), shortest(true)]) {
      expect(share).toBeGreaterThan(0.12);
      expect(share).toBeLessThan(0.45);
    }
  });
});
