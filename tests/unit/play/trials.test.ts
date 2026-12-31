import { describe, expect, it } from 'vitest';

import type { Enemy } from '../../../src/core/battle/battle';
import { MAX_LEVEL } from '../../../src/core/party/hero';
import { balancePage } from '../../../tools/docs/balance';
import { outlook, type Outlook } from '../../../tools/play/balance';
import { BOSS_TRIALS, complaints, UNEVEN, weigh, type Balance, type BossTrial } from '../../../tools/play/trials';
import { buildContent } from '../../../tools/content/build';
import { makeContent } from '../../helpers/world';

const small = makeContent();
const ready = { level: 3, party: { rowan: { weapon: 'sword' } }, bag: {} };
const against = (...foes: string[]) => ({ foes, background: 'cellar', canFlee: true });

describe('outlook', () => {
  it('counts victories, wounds and rounds', () => {
    const easy = outlook(small, ready, against('Rat'), 20);
    expect(easy.won).toBe(1);
    expect(easy.hurt).toBeGreaterThan(0);
    expect(easy.hurt).toBeLessThan(0.5);
    expect(easy.rounds).toBeGreaterThanOrEqual(1);
    expect(easy.short).toBe(1);
    // Nobody wins against the boss as quickly as that, if they win at all.
    expect(outlook(small, { ...ready, level: 9 }, against('Boss', 'Boss', 'Boss', 'Boss'), 5).short).toBeLessThan(1);
    expect(outlook(small, ready, against('Rat'), 20)).toEqual(easy);
  });

  it('does not take new levels for health', () => {
    const rat = { ...small.enemies['Rat'], xp: 5000 } as NonNullable<(typeof small.enemies)['Rat']>;
    const rich = { ...small, enemies: { ...small.enemies, Rat: rat } };
    expect(outlook(rich, ready, against('Rat'), 20).hurt).toBe(
      outlook(small, ready, against('Rat'), 20).hurt,
    );
  });

  it('sends a whole party, each in their own gear', () => {
    const party = { rowan: { weapon: 'sword' }, wren: { weapon: 'bow', armour: 'vest' } };
    const alone = outlook(small, ready, against('Boss'), 20);
    const together = outlook(small, { ...ready, party }, against('Boss'), 20);
    expect(together.won).toBeGreaterThanOrEqual(alone.won);
    expect(together.rounds).toBeLessThan(alone.rounds);
  });

  it('can leave out what depends on an element', () => {
    const grown = { ...ready, level: 5 };
    const crowd = against('Rat', 'Rat', 'Rat');
    const cold = outlook(small, { ...grown, avoid: 'fire' }, crowd, 20);
    expect(cold.rounds).toBeGreaterThan(outlook(small, grown, crowd, 20).rounds);
  });

  it('can fight on as if nothing about the enemy ever changed', () => {
    const phase = { background: 'cellar', moves: [{ skillId: 'attack', weight: 1 }], nears: '', begins: '' };
    const list = [
      { ...phase, steel: 0.05, magic: 0.05 },
      { ...phase, steel: 1, magic: 1 },
    ];
    const boss = { ...small.enemies['Boss'], phases: { rounds: 2, list } } as never;
    const world = { ...small, enemies: { ...small.enemies, Boss: boss } };
    const strong = { ...ready, level: 9 };
    const heedful = outlook(world, strong, against('Boss'), 20);
    const heedless = outlook(world, { ...strong, isHeedless: true }, against('Boss'), 20);
    // Whoever strikes at water has no magic left when it would help.
    expect(heedless.hurt).toBeGreaterThan(heedful.hurt);
    expect(outlook(small, { ...strong, isHeedless: true }, against('Rat'), 5).won).toBe(1);
  });

  it('can let somebody help, or leave that out', () => {
    const strong = { ...ready, level: 9 };
    const alone = against('Boss');
    const helped = { ...alone, helper: { enemyId: 'Boss', side: 'party', every: 1, nears: 'Soon.' } } as const;
    const together = outlook(small, strong, helped, 20);
    const byThemselves = outlook(small, strong, alone, 20);
    expect(together.rounds).toBeLessThan(byThemselves.rounds);
    expect(outlook(small, { ...strong, isAlone: true }, helped, 20)).toEqual(byThemselves);
  });

  it('can forget about somebody who copies', () => {
    const boss = { ...(small.enemies['Boss'] as Enemy), mirrors: 'last' } as const;
    const world = makeContent({ enemies: { ...small.enemies, Boss: boss } });
    const pair = { ...ready, level: 9, party: { rowan: { weapon: 'sword' }, wren: { weapon: 'bow' } } };
    const careful = outlook(world, pair, against('Boss'), 20);
    const heedless = outlook(world, { ...pair, isHeedless: true }, against('Boss'), 20);
    // Somebody who only stands guard does no harm, and so it takes longer.
    expect(careful.rounds).toBeGreaterThan(heedless.rounds);
  });

  it('can leave plates on, and guess at riddles', () => {
    const boss = small.enemies['Boss'] as Enemy;
    const riddles: Enemy['riddles'] = {
      every: 2,
      list: [{ question: 'What?', answers: ['This', 'That', 'Neither'], right: 0 }],
      right: { says: 'Yes.', gives: ['stun', 'exposed'] },
      wrong: { says: 'No.', gives: ['roused'] },
    };
    const plates = { count: 3, blows: 4, blocks: 0.3, hastens: 0 };
    const rowan = small.heroes['rowan'] as NonNullable<(typeof small.heroes)[string]>;
    const worldWith = (special: Partial<Enemy>) =>
      makeContent({
        enemies: { ...small.enemies, Boss: { ...boss, ...special } },
        heroes: { ...small.heroes, rowan: { ...rowan, skills: [{ level: 1, skillId: 'breaker' }] } },
      });
    const strong = { ...ready, level: 12 };
    const plated = worldWith({ plates });
    const broken = outlook(plated, strong, against('Boss'), 20);
    expect(outlook(plated, { ...strong, avoid: 'breaking' }, against('Boss'), 20).rounds).toBeGreaterThan(broken.rounds);
    const curious = worldWith({ riddles });
    const wise = outlook(curious, strong, against('Boss'), 20);
    const guessed = outlook(curious, { ...strong, isGuessing: true }, against('Boss'), 20);
    expect(guessed.rounds).toBeGreaterThan(wise.rounds);
    expect(guessed.hurt).toBeGreaterThan(wise.hurt);
  });

  it('can do without warmth, and without a blade that cuts through scales', () => {
    const boss = small.enemies['Boss'] as Enemy;
    const attack = small.skills['attack'] as NonNullable<(typeof small.skills)[string]>;
    const antidote = small.items['antidote'] as NonNullable<(typeof small.items)[string]>;
    const warm = [{ type: 'cure', statuses: ['frozen', 'poison'] }];
    const worldWith = (special: Partial<Enemy>) =>
      makeContent({
        items: {
          ...small.items,
          stone: { ...antidote, id: 'stone', effects: warm } as never,
          blade: { ...small.items['sword'], id: 'blade', pierces: true } as never,
        },
        skills: {
          ...small.skills,
          freeze: { ...attack, id: 'freeze', effects: [{ type: 'afflict', status: 'frozen', chance: 0.7 }] },
        },
        enemies: { ...small.enemies, Boss: { ...boss, ...special } },
      });
    const party = { rowan: { weapon: 'blade' }, wren: { weapon: 'bow' } };
    const strong = { ...ready, level: 12, party };
    const cold = worldWith({ hp: 400, moves: [{ skillId: 'freeze', weight: 1 }, { skillId: 'attack', weight: 1 }] });
    const stones = { ...strong, bag: { stone: 40 } };
    const quick = outlook(cold, stones, against('Boss'), 20);
    expect(outlook(cold, { ...stones, avoid: 'thawing' }, against('Boss'), 20).rounds).toBeGreaterThan(quick.rounds);
    const scaly = worldWith({ hp: 300, scales: 0.1 });
    const open = outlook(scaly, strong, against('Boss'), 20);
    expect(outlook(scaly, { ...strong, avoid: 'piercing' }, against('Boss'), 20).rounds).toBeGreaterThan(open.rounds * 2);
  });

  it('can be hopeless, or endless', () => {
    const hopeless = outlook(small, { level: 1, party: { rowan: {} }, bag: {} }, against('Boss', 'Boss', 'Boss'), 5);
    expect(hopeless).toMatchObject({ won: 0, hurt: 0 });
    const lazy = { ...small.enemies['Boss'], hp: 1e6, attack: 0, moves: [{ skillId: 'nap', weight: 1 }] };
    const endless = {
      ...small,
      skills: { ...small.skills, nap: { ...small.skills['attack'], id: 'nap', effects: [] } },
      enemies: { ...small.enemies, Boss: lazy },
    } as typeof small;
    expect(() => outlook(endless, ready, against('Boss'), 1)).toThrow('Nobody wins');
  });
});

describe('the report', () => {
  const content = buildContent();

  it('needs a battle for every boss', () => {
    expect(() => weigh({ ...content, scripts: {} }, { boss: 1, wild: 1 })).toThrow('No script leads');
  });

  it('becomes a page', () => {
    const page = balancePage(content, weigh(content, { boss: 5, wild: 5 }), []);
    expect(page).toContain('| Gnawbrand | 6 | Iron Sword, Padded Coat, Oak Shield, 5 × Minor Potion |');
    expect(page).toContain('| Sir Halvard | 10 | Steel Sword +1, Chain Shirt +1, Kite Shield +1, 5');
    expect(page).toMatch(/\d+% without upgrades/);
    expect(page).toContain('| mill-cellar | 2 | Cellar Rat, Cellar Rat |');
    expect(page).toContain('do 20% less harm, and on\nHard 10% more.');
    expect(page).toMatch(/\| Gnawbrand( \| \d+%){6} \|/);
    expect(page).toMatch(/\| Hard \| \d+% \| \d+ \| \d+% \|/);
    expect(page).toContain('Captain Morrow is an exception on Hard.');
    // The fights in the book have a table of their own, with the gear only once.
    const [before = '', book = ''] = page.split('## The second edition');
    expect(before).not.toContain('All thirteen in a row');
    expect(book).toContain('fights are for level\n60');
    expect(book).toMatch(/\| Gnawbrand( \| \d+%){3} \| \d+ \| \d+% without upgrades, \d+% without the right bag \|/);
    expect(book).toMatch(/\| All thirteen in a row( \| \d+%){3} \|/);
    expect(page).not.toContain('Whole games');
    const chapter = { level: 5, gold: 70, battles: 9, defeats: 1, rounds: 40, plainRounds: 10, earned: 300, spent: 230, seconds: 600 };
    const played = balancePage(content, { bosses: [], wild: [] }, [
      { route: 'story', difficulty: 'normal', seed: 1, chapters: [chapter] },
    ]);
    expect(played).toContain('## Whole games');
    expect(played).not.toContain('## The second edition');
    expect(played).toContain('| The story and nothing else | 1 | 5 | 10 |');
    const pair = {
      level: 9,
      party: { rowan: { weapon: 'iron-sword' }, ghost: { charm: 'silver-bell' } },
      forged: 1,
      bag: { potion: 2 },
    };
    const known = { ...content, heroes: { ...content.heroes, ghost: { ...content.heroes['rowan'], name: 'Ghost' } } };
    const { bosses, wild } = weigh(content, { boss: 1, wild: 1 });
    const page2 = balancePage(known as typeof content, { bosses: bosses.map((boss) => ({ ...boss, ready: pair })), wild }, []);
    expect(page2).toContain('| 9 | Rowan: Iron Sword +1. Ghost: Silver Bell +1. 2 × Potion |');
  });

  it('complains about everything that is out of balance', () => {
    const seen = (won: number, hurt = 0): Outlook => ({ won, hurt, rounds: 5, short: 0 });
    const elsewhere = {
      easy: { asPlanned: seen(0.96), stronger: seen(1) },
      hard: { asPlanned: seen(0.5), stronger: seen(0.95) },
    };
    const boss = {
      ...{ id: 'ogre', ready, stronger: seen(1), elsewhere },
      ...{ asPlanned: seen(0.7), unprepared: [{ what: 'gear', outlook: seen(0.2) }] },
    };
    const onWolves = { easy: seen(1), hard: seen(0.9) };
    const wild = { id: 'wood', ready, foes: ['wolf', 'wolf'], outlook: seen(1, 0.2), elsewhere: onWolves };
    const good: Balance = { bosses: [boss], wild: [wild] };
    expect(complaints(good)).toEqual([]);
    expect(
      complaints({
        bosses: [
          { ...boss, asPlanned: seen(0.95) },
          { ...boss, asPlanned: seen(0.3), stronger: seen(0.8) },
        ],
        wild: [{ ...wild, outlook: seen(0.5, 0.9) }],
      }),
    ).toEqual([
      'ogre: won 95%, not 60% to 85%',
      'ogre: won 30%, not 60% to 85%',
      'ogre: gear makes too little difference (20% without)',
      'ogre: a strong party still wins only 80%',
      'wood, wolf + wolf: won only 50%',
      'wood, wolf + wolf: a victory costs 90% of all health',
      // Hard is measured against Normal, so this one is out of place as well.
      'ogre: no harder on hard',
    ]);
  });

  it('complains about Easy and Hard as well', () => {
    const seen = (won: number): Outlook => ({ won, hurt: 0, rounds: 5, short: 0 });
    const both = (asPlanned: number, stronger = 1) => ({ asPlanned: seen(asPlanned), stronger: seen(stronger) });
    const ogre = { id: 'ogre', ready, unprepared: [], ...both(0.7), elsewhere: { easy: both(0.96), hard: both(0.5, 0.9) } };
    const wolf = { id: 'wood', ready, foes: ['wolf'], outlook: seen(1), elsewhere: { easy: seen(1), hard: seen(0.8) } };
    const on = (elsewhere: typeof ogre.elsewhere, id = 'ogre'): readonly string[] =>
      complaints({ bosses: [{ ...ogre, id, elsewhere }], wild: [] });
    expect(complaints({ bosses: [ogre], wild: [wolf] })).toEqual([]);
    expect(on({ easy: both(0.7, 0.9), hard: both(0.85, 0.8) })).toEqual([
      'ogre: won 70% on easy, not 85% to 100%',
      'ogre: no easier on easy',
      'ogre: a strong party still wins only 90% on easy',
      'ogre: won 85% on hard, not 35% to 80%',
      'ogre: no harder on hard',
      'ogre: a strong party still wins only 80% on hard',
    ]);
    expect(on({ easy: both(0.96), hard: both(0.3, 0.9) })).toEqual(['ogre: won 30% on hard, not 35% to 80%']);
    const tame = { ...wolf, elsewhere: { easy: seen(0.9), hard: seen(0.7) } };
    expect(complaints({ bosses: [], wild: [tame] })).toEqual([
      'wood, wolf: won only 90% on easy',
      'wood, wolf: won only 70% on hard',
    ]);
    // Where a fight hangs on a few great blows, the stronger party has to have it harder on Hard.
    const [uneven] = UNEVEN;
    expect(on({ easy: both(0.96), hard: both(0.9, 0.95) }, uneven)).toEqual([]);
    expect(on({ easy: both(0.96), hard: both(0.9, 1) }, uneven)).toEqual([`${uneven}: no harder on hard`]);
    expect(on({ easy: both(0.96), hard: both(0.3, 0.9) }, uneven)).toEqual([`${uneven}: won 30% on hard, not 35% to 80%`]);
  });

  it('asks less of the hardest fight, which nobody can be too strong for', () => {
    const seen = (won: number): Outlook => ({ won, hurt: 0, rounds: 5, short: 0 });
    const hardest = { id: 'ogre', ready: { ...ready, level: MAX_LEVEL }, stronger: null, unprepared: [] };
    const at = (won: number, onHard = 0.25): readonly string[] => {
      const elsewhere = {
        easy: { asPlanned: seen(0.98), stronger: null },
        hard: { asPlanned: seen(onHard), stronger: null },
      };
      return complaints({ bosses: [{ ...hardest, asPlanned: seen(won), elsewhere }], wild: [] });
    };
    expect(at(0.5)).toEqual([]);
    expect(at(0.7)).toEqual(['ogre: won 70%, not 45% to 65%']);
    expect(at(0.5, 0.1)).toEqual(['ogre: won 10% on hard, not 20% to 100%']);

    const [rat] = BOSS_TRIALS as readonly [BossTrial];
    const { bosses } = weigh(content, { boss: 1, wild: 1 }, { bosses: [{ ...rat, ready: { ...rat.ready, level: MAX_LEVEL } }], zones: [] });
    expect(bosses[0]?.stronger).toBeNull();
    expect(balancePage(content, { bosses, wild: [] }, [])).toMatch(/\| Gnawbrand \| 60 \|.*\| - \|/);
  });
});
