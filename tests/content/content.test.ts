import { describe, expect, it } from 'vitest';

import { CHARACTERS } from '../../src/content/characters';
import { TERRAINS } from '../../src/content/terrains';
import { STATUS_WORDS } from '../../src/game/presenters/party';
import { AwardShelf } from '../../src/game/presenters/awards';
import { EquipmentPage } from '../../src/game/presenters/pages/equipment';
import { ForgePage } from '../../src/game/presenters/pages/forge';
import { ItemsPage } from '../../src/game/presenters/pages/items';
import { BLOCK } from '../../src/core/world/sight';
import { JournalPage } from '../../src/game/presenters/pages/journal';
import type { Page } from '../../src/game/presenters/pages/page';
import { ShopPage } from '../../src/game/presenters/pages/shop';
import { SkillsPage } from '../../src/game/presenters/pages/skills';
import { MapPage } from '../../src/game/presenters/pages/map';
import { TravelPage } from '../../src/game/presenters/pages/travel';
import { Session } from '../../src/game/presenters/session';
import { measure, wrap } from '../../src/game/presenters/text';
import { tabsInSight } from '../../src/game/presenters/view';
import { planGround } from '../../src/game/presenters/tiles';
import { THEME } from '../../src/game/ui/theme';
import { movesOf, type Enemy } from '../../src/core/battle/battle';
import type { TemperId } from '../../src/core/forge/tempers';
import { perform } from '../../src/core/engine';
import { countOf } from '../../src/core/items/bag';
import { newHero, xpForLevel } from '../../src/core/party/hero';
import { startScript } from '../../src/core/script/run';
import { lookup } from '../../src/core/state/lookup';
import { newGame, type GameState } from '../../src/core/state/state';
import { canEnter, personInFront, visibleProps } from '../../src/core/world/explore';
import { drawSprites } from '../../tools/art/build';
import { artFacts } from '../../tools/art/facts';
import { fontWidths, GLYPHS } from '../../tools/art/font';
import { buildTiles } from '../../tools/art/tiles';
import { buildContent } from '../../tools/content/build';
import { findProblems } from '../../tools/content/validate';

const content = buildContent();
const sprites = drawSprites();
const { sheet } = buildTiles();

/** Things that people sell, write and wait behind. */
const FURNITURE = new Set(['desk', 'counter', 'market-stall']);

describe('the content of the game', () => {
  it('has no broken references, dead ends or unreadable letters', () => {
    expect(findProblems(content, artFacts())).toEqual([]);
  });

  it('has a picture for every prop and every character', () => {
    for (const id of Object.keys(content.props)) {
      expect(sprites, id).toHaveProperty([`prop/${id}`]);
    }
    for (const { name, sprite } of CHARACTERS) {
      if (sprite !== null) expect(sprites, name).toHaveProperty([`character/${sprite}/down/0`]);
    }
  });

  it('lets people behind a desk or a counter be spoken to from the front', () => {
    const behind = Object.values(content.maps).flatMap((map) =>
      map.actors.flatMap((actor) => {
        // Whoever comes and goes is there now.
        const needed = actor.when.filter(({ isSet }) => isSet);
        const flags = Object.fromEntries(needed.map(({ flag }) => [flag, true] as const));
        const party = { x: actor.x, y: actor.y + 2 };
        const isDesk = visibleProps(map, flags).some(({ prop, x, y }) => {
          const mark = content.props[prop]?.solid[actor.y + 1 - y]?.[actor.x - x];
          return mark === '#' && FURNITURE.has(prop);
        });
        return isDesk && canEnter(content, map, flags, party) ? [{ map, actor, flags, party }] : [];
      }),
    );
    expect(behind.map(({ actor }) => actor.id)).toContain('osric');
    for (const { map, actor, flags, party } of behind) {
      const position = { ...party, mapId: map.id, facing: 'up' } as const;
      const found = personInFront(content, { ...newGame(content, 1), flags, position });
      expect(found?.id, map.id).toBe(actor.id);
    }
  });

  it('has a ground picture for every terrain', () => {
    expect(TERRAINS.map(({ id }) => id).filter((id) => sheet[id] === undefined)).toEqual([]);
    for (const map of Object.values(content.maps)) {
      expect(planGround(map, sheet).rows).toHaveLength(map.height);
    }
  });

  it('leads from every shrine to every other one', () => {
    const shrines = Object.values(content.maps).filter(({ props }) => props.some(({ prop }) => prop === 'shrine'));
    expect(content.travel.map(({ to }) => to.mapId).sort()).toEqual(shrines.map(({ id }) => id).sort());
    // A place is called the same in the list as in the banner on arriving there.
    expect(content.travel.map(({ name }) => name)).toEqual(
      content.travel.map(({ to }) => content.maps[to.mapId]?.name),
    );
  });

  it('writes a base for every prop that is as large as it says', () => {
    for (const { id, solid, width, height } of Object.values(content.props)) {
      expect(solid.length, id).toBe(height);
      expect(solid.every((row) => row.length === width), id).toBe(true);
    }
  });

  it('keeps every picture of the ground on one sheet that a phone can load', () => {
    const { canvas } = buildTiles();
    expect(Math.max(canvas.width, canvas.height)).toBeLessThanOrEqual(2048);
  });

  it('has a loop for every song and an end for every sound', () => {
    expect(Object.values(content.songs).every(({ loop }) => loop)).toBe(true);
    expect(Object.values(content.sounds).every(({ loop }) => !loop)).toBe(true);
    // Only the dragon takes its time, and twenty embers that sing right to the end.
    const long = Object.entries(content.sounds).filter(([, { seconds }]) => seconds >= 3);
    expect(long.map(([id]) => id).sort()).toEqual(['dragon-line', 'dragon-line-right', 'ember-song']);
  });
});

describe('the words of the game', () => {
  const widths = fontWidths(GLYPHS);
  const { page, message } = { page: THEME.page, message: THEME.battle.message };
  const padding = THEME.space.window * 2;
  const linesOf = (text: string, width: number): number => wrap(text, widths, width - padding).length;

  const listRoom = page.list.width - padding - THEME.space.cursor;
  const sideRoom = page.side.width - padding;
  /** With the title, and with the last line clear of the edge. */
  const factRoom = Math.floor((page.side.height - padding) / THEME.font.lineHeight) - 1;

  /** Somebody who owns everything there is, and has done everything there is to do. */
  const owner = (gold: number, level: number, temper: TemperId | null, flags: GameState['flags']): Session => {
    const items = Object.values(content.items);
    const slots = Object.fromEntries(
      items.flatMap((item) =>
        item.kind === 'gear' && item.wearers === null
          ? [[item.slot, { itemId: item.id, level, temper }] as const]
          : [],
      ),
    );
    // Whoever has done everything has won everything, and whoever has done nothing has won nothing.
    const shelf = new AwardShelf(content);
    if (Object.keys(flags).length > 0) {
      const awards = content.awards.map(({ id }) => id);
      shelf.add({ state: newGame(content, 1), seconds: 0, savedAt: 0, awards });
    }
    const state = {
      ...newGame(content, 1),
      flags,
      gold,
      party: Object.keys(content.heroes).map((id) => {
        const hero = newHero(content, id);
        return { ...hero, xp: xpForLevel(50), mp: 0, gear: { ...hero.gear, ...slots } };
      }),
      bag: gold === 0 ? {} : Object.fromEntries(items.map(({ id }) => [id, 9])),
      armoury: items
        .filter(({ kind }) => kind === 'gear')
        .map(({ id }) => ({ itemId: id, level, temper })),
      // The story leads to every boss only once.
      beaten: Object.fromEntries(
        Object.values(content.enemies).map(({ id, isBoss }) => [id, isBoss ? 1 : 9999]),
      ),
    };
    return new Session(content, state, 0, shelf);
  };

  /** All that is wrong with what a page shows, whatever line the cursor is on. */
  const troubles = (shown: Page): readonly string[] => {
    const found: string[] = [];
    const check = (isFine: boolean, what: string, text: string): void => {
      if (!isFine) {
        found.push(`${shown.view.title}, ${what}: ${text}`);
      }
    };
    shown.view.tabs.forEach((_tab, tab) => {
      shown.point('tab', tab);
      const { title, tabs, corner } = shown.view;
      const [name, count] = [title, corner].map((text) => measure(text, widths) + page.tabGap) as [number, number];
      const room = page.bar.width - padding - THEME.space.cursor - page.tabGap - name - count;
      const lengths = tabs.map((text) => measure(text, widths));
      const { first, end } = tabsInSight(lengths, tab, { room, gap: page.tabGap, arrow: page.tabGap });
      // Those that are not in sight are never far away.
      check(end - first >= Math.min(3, tabs.length), 'bar', corner);
      const lines = shown.view.list?.items ?? [];
      lines.forEach(({ label, value, detail, reason }, row) => {
        shown.point('row', row);
        const gap = value === undefined ? 0 : THEME.space.gap;
        const width = measure(label, widths) + measure(value ?? '', widths) + gap;
        check(width <= listRoom, 'line', `${label} ${value ?? ''}`);
        for (const text of [detail, reason ?? '', shown.view.detail]) {
          const room = shown.view.side?.kind === 'map' ? page.list.width : page.detail.width;
          check(linesOf(text, room) <= 3, 'description', text);
        }
        const { side } = shown.view;
        if (side?.kind === 'map') {
          check(measure(side.title, widths) <= sideRoom, 'title', side.title);
        }
        if (side?.kind === 'facts') {
          check(measure(side.title, widths) <= sideRoom, 'title', side.title);
          // The picture of an award is as high as its frame, with some room above and below.
          const frame = side.picture === undefined ? null : lookup(sprites, side.picture.frameId, 'picture');
          const pictureRoom = frame === null ? 0 : frame.height + THEME.space.gap * 2;
          const lines = side.facts.length + pictureRoom / THEME.font.lineHeight;
          check(lines <= factRoom, 'number of facts', side.title);
          for (const fact of side.facts) {
            const next = fact.next === undefined ? 0 : measure(fact.next, widths) + THEME.space.gap * 4;
            const wide = measure(fact.label, widths) + measure(fact.value, widths) + next + THEME.space.gap;
            check(wide <= sideRoom, 'fact', `${fact.label} ${fact.value}`);
          }
          const { heads, rows } = side.table ?? { heads: [], rows: [] };
          check(side.facts.length + rows.length + Math.min(1, rows.length) <= factRoom, 'table', side.title);
          for (const { label: name, values } of rows) {
            const left = sideRoom - page.column * (heads.length - 1);
            for (const [column, { value: now, next }] of values.entries()) {
              const arrow = next === undefined ? 0 : measure(next, widths) + THEME.space.gap * 4;
              const taken = column === 0 ? measure(name, widths) + THEME.space.gap : THEME.space.gap;
              check(measure(now, widths) + arrow + taken <= (column === 0 ? left : page.column), 'cell', name);
            }
          }
        }
      });
    });
    return [...new Set(found)];
  };

  /** Every flag that the journal looks at. */
  const everything = Object.fromEntries(
    [
      ...content.quests.flatMap(({ notes, done }) => [...notes.flatMap(({ when }) => when), ...done]),
      ...content.secrets.flatMap(({ found, clues }) => [
        { flag: found },
        ...clues.flatMap(({ when }) => when),
      ]),
      ...content.endings.map(({ seen }) => ({ flag: seen })),
      ...content.rematches.flatMap(({ clues, open, won }) => [
        ...clues.flatMap(({ when }) => when),
        ...open,
        { flag: won },
      ]),
    ].map(({ flag }) => [flag, true] as const),
  );

  it.each([
    ['with everything', owner(99_999, 2, null, everything)],
    ['with nothing to pay with', owner(0, 2, null, {})],
    ['with a temper on everything', owner(99_999, 3, 'steadfast', everything)],
    ['with the longest temper', owner(0, 3, 'keen', {})],
    ['with nothing to pay for the best', owner(0, 4, 'steadfast', everything)],
    ['with the best of everything', owner(99_999, 5, 'ward', everything)],
  ])('fit onto every page %s', (_how, session) => {
    const pages = [ItemsPage, EquipmentPage, SkillsPage, JournalPage, ForgePage, TravelPage, MapPage];
    expect(pages.flatMap((Kind) => troubles(new Kind(session)))).toEqual([]);
  });

  it('fit onto the map of every place, and onto the list of places in every region', () => {
    const seen = Object.fromEntries(
      Object.values(content.maps).map(({ id, width, height }) => {
        const blocks = Math.ceil(width / BLOCK) * Math.ceil(height / BLOCK);
        return [id, `${width}x${height}:${'_'.repeat(Math.ceil(blocks / 6))}`];
      }),
    );
    const { state } = owner(0, 2, null, everything);
    const found = Object.values(content.maps).flatMap(({ id }) => {
      const position = { mapId: id, x: 1, y: 1, facing: 'up' } as const;
      return troubles(new MapPage(new Session(content, { ...state, seen, position })));
    });
    const region = new MapPage(new Session(content, { ...state, seen }));
    content.regions.forEach((_region, row) => {
      region.point('tab', 1);
      region.tap('row', row);
      region.view.list?.items.forEach(({ label, value = '', detail }) => {
        if (measure(label, widths) + measure(value, widths) + THEME.space.gap > listRoom || linesOf(detail, page.list.width) > 3) {
          found.push(`${label}: ${detail}`);
        }
      });
      region.point('tab', 0);
    });
    expect([...new Set(found)]).toEqual([]);
  });

  it('fit into every shop, whoever goes in', () => {
    const { state } = owner(99_999, 2, null, everything);
    const doors = Object.entries(content.scripts).flatMap(([scriptId, script]) =>
      script.flatMap(({ op }, line) => (op === 'shop' ? [{ scriptId, line }] : [])),
    );
    expect(doors.length).toBeGreaterThan(5);
    const pages = doors.map((script) => new ShopPage(new Session(content, { ...state, armoury: [], script })));
    expect(pages.flatMap((shop) => troubles(shop))).toEqual([]);
  });

  it('fit into a riddle, with an answer on every line', () => {
    const riddlers = Object.values(content.enemies).flatMap(({ riddles }) => riddles ?? []);
    const { width } = THEME.battle.party;
    for (const { list, right, wrong } of riddlers) {
      for (const { question, answers } of list) {
        expect(linesOf(question, message.width), question).toBeLessThanOrEqual(3);
        expect(answers.length, question).toBeLessThanOrEqual(THEME.battle.lines);
        for (const answer of answers) {
          expect(measure(answer, widths) + THEME.space.cursor + padding, answer).toBeLessThanOrEqual(width);
        }
      }
      for (const { says } of [right, wrong]) {
        expect(linesOf(says, message.width), says).toBe(1);
      }
    }
  });

  it('fit into a lesson, also when it says that something else comes first', () => {
    const lessons = Object.values(content.enemies).flatMap(({ lesson }) => lesson ?? []);
    expect(lessons.length).toBeGreaterThan(0);
    for (const { begins, rounds } of lessons) {
      expect(linesOf(begins, message.width), begins).toBe(1);
      for (const { says, how } of rounds) {
        expect(linesOf(says, message.width), says).toBeLessThanOrEqual(2);
        expect(linesOf(`Not now. ${how}`, message.width), how).toBeLessThanOrEqual(2);
      }
    }
  });

  it('fit for every step of a quest and every clue', () => {
    const { quests, secrets, enemies, rematches } = content;
    const texts = [
      ...rematches.flatMap(({ about, clues }) => [about, ...clues.map(({ text }) => text)]),
      ...quests.flatMap(({ notes }) => notes.map(({ text }) => text)),
      ...secrets.flatMap(({ about, clues }) => [about, ...clues.map(({ text }) => text)]),
      ...Object.values(enemies).map(({ about }) => about),
    ];
    expect(texts.filter((text) => linesOf(text, page.detail.width) > 3)).toEqual([]);
  });

  it('say the same about a rematch in the journal as in the book', () => {
    const said = ({ id }: { readonly id: string }): string => JSON.stringify(content.scripts[`plate-${id}`]);
    const different = content.rematches
      .filter(({ enemyId }) => enemyId !== null)
      .filter((one) => !said(one).includes(JSON.stringify(`"${one.about}"`).slice(1, -1)));
    expect(different.map(({ id }) => id)).toEqual([]);
  });

  it('fit onto the card between chapters', () => {
    const scale = THEME.font.large / THEME.font.size;
    const names = Object.values(content.chapters);
    expect(names.filter((name) => measure(name, widths) * scale > page.bar.width)).toEqual([]);
  });

  it('leave room for what comes of a skill in a battle', () => {
    const names = Object.values(content.enemies).map(({ name }) => `${name} B`);
    const longest = names.reduce((a, b) => (measure(a, widths) > measure(b, widths) ? a : b));
    const tooLong = Object.values(content.skills)
      .filter(({ effects }) => effects.some(({ type }) => type !== 'windUp'))
      .filter(({ says }) => linesOf(says.replace('{name}', longest), message.width) > 1);
    expect(tooLong).toEqual([]);
  });

  it('fit into the lists', () => {
    const room = page.list.width - padding - THEME.space.cursor - measure('Weapon', widths) - 6;
    const names = [...Object.values(content.items), ...Object.values(content.skills)].map(
      ({ name }) => name,
    );
    expect(names.filter((name) => measure(name, widths) > room)).toEqual([]);
  });
});

describe('the items', () => {
  it('that work on the road, not on a hero, do not ask for a hero', () => {
    const forTheRoad = Object.values(content.items).filter(
      (item) => item.kind === 'potion' && item.effects.every(({ type }) => type === 'repel'),
    );
    expect(forTheRoad.map(({ id }) => id)).toEqual(['bitterroot']);
    expect(forTheRoad).toEqual([expect.objectContaining({ target: 'all-allies' })]);
  });
});

describe('the heroes', () => {
  it('have room for what they lose, four at once and with three digits each', () => {
    const { hpGauge, mpGauge, name, ailments, width, aside, numberAt, crowdedHeight } = THEME.battle.party;
    const { cursor, window, gap } = THEME.space;
    const widths = fontWidths(GLYPHS);
    const { large, size, edge } = THEME.font;
    expect(measure('HP 999/999', widths)).toBeLessThanOrEqual(hpGauge);
    expect(measure('MP 999/999', widths)).toBeLessThanOrEqual(mpGauge);
    expect(cursor + name + hpGauge + gap + mpGauge + gap + ailments).toBeLessThanOrEqual(width - window * 2);
    const number = (measure('999', widths) * large) / size + edge * 2;
    // It hides nothing on its left, and stays in the window on its right.
    expect(number / 2).toBeLessThanOrEqual(numberAt);
    expect(numberAt + aside + number / 2).toBeLessThanOrEqual(gap + ailments);
    // The next line is too near, so the number there steps aside. The line after that is far enough away.
    expect(aside).toBeGreaterThanOrEqual(number);
    expect(crowdedHeight * 2).toBeGreaterThanOrEqual(large + edge * 2);
  });

  it('have names that fit in front of their health', () => {
    const room = THEME.battle.party.name - THEME.space.gap;
    const widths = fontWidths(GLYPHS);
    for (const { name } of Object.values(content.heroes)) {
      expect(measure(name, widths), name).toBeLessThanOrEqual(room);
    }
  });
});

describe('everything that can be owned', () => {
  it('can be found, bought or won somewhere', () => {
    const lines = Object.values(content.scripts).flat();
    const foes = [
      ...Object.values(content.zones).flatMap(({ groups }) => groups.flatMap(({ foes: ids }) => ids)),
      ...lines.flatMap((line) => (line.op === 'battle' ? line.foes : [])),
    ];
    const sources = new Set([
      ...lines.flatMap((line) =>
        line.op === 'give' ? [line.itemId] : line.op === 'reforge' ? [line.to] : [],
      ),
      ...lines.flatMap((line) => (line.op === 'shop' ? (content.shops[line.shopId]?.stock ?? []) : [])),
      ...foes.flatMap((id) => content.enemies[id]?.drop?.itemId ?? []),
      ...Object.values(content.heroes).flatMap(({ gear }) => Object.values(gear)),
    ]);
    // Materials of later chapters say where they will be found. Until then they keep gear at +3.
    const missing = Object.values(content.items).filter(({ id }) => !sources.has(id));
    expect(missing.filter((item) => !('foundIn' in item)).map(({ id }) => id)).toEqual([]);
  });
});

describe('the enemies', () => {
  const groups = [
    ...Object.values(content.zones).flatMap(({ groups }) => groups.map(({ foes }) => foes)),
    ...Object.values(content.scripts).flatMap((script) =>
      script.flatMap((line) => (line.op === 'battle' ? [line.foes, ...(line.more ?? [])] : [])),
    ),
  ];
  const pictureOf = (id: string): string => content.enemies[id]?.drawnAs ?? id;

  it('never cause more at once than there is room for next to a hero', () => {
    const widths = fontWidths(GLYPHS);
    // A warning may be all that a move is, but the blow that follows causes something.
    const wordsFor = (skillId: string): readonly string[] => {
      const { target, effects } = lookup(content.skills, skillId, 'skill');
      const isForHeroes = target === 'one-foe' || target === 'all-foes';
      return effects.flatMap((effect) => {
        if (effect.type === 'windUp') {
          return wordsFor(effect.next);
        }
        return effect.type === 'afflict' && isForHeroes ? [STATUS_WORDS[effect.status]] : [];
      });
    };
    for (const foes of groups) {
      const statuses = foes
        .flatMap((id) => movesOf(content.enemies[id] as Enemy))
        .flatMap(({ skillId }) => wordsFor(skillId));
      const all = [...new Set(statuses)].join(', ');
      expect(measure(all, widths), `${foes.join()}: ${all}`).toBeLessThanOrEqual(
        THEME.battle.party.ailments,
      );
    }
  });

  it('stand next to each other on the screen, all of them', () => {
    const { room, gap } = THEME.battle;
    for (const foes of groups) {
      const width = foes.reduce((sum, id) => sum + (sprites[`enemy/${pictureOf(id)}`]?.width ?? Infinity), 0);
      expect(width + gap * (foes.length - 1), foes.join()).toBeLessThanOrEqual(room);
    }
  });

  it('stay below the message, even in the air', () => {
    const { floor, ceiling, flight } = THEME.battle;
    const flyers = Object.values(content.enemies).flatMap(({ id, phases }) =>
      (phases?.list ?? []).filter(({ high }) => high !== undefined).map(({ picture = pictureOf(id) }) => picture),
    );
    expect(new Set(flyers).size).toBeGreaterThan(1);
    for (const id of flyers) {
      const [low, high] = [id, `${id}-high`].map((name) => sprites[`enemy/${name}`]?.height ?? Infinity);
      const feet = Math.max(floor, ceiling + (low as number));
      expect(feet - flight - (high as number), id).toBeGreaterThanOrEqual(ceiling);
    }
  });
});

describe('the people', () => {
  /** What somebody has said and given by the time they ask a question. */
  const visit = (state: GameState, scriptId: string): GameState => {
    let next = startScript(content, state, scriptId).state;
    while (next.script !== null && content.scripts[scriptId]?.[next.script.line]?.op !== 'ask') {
      next = perform(content, next, { type: 'continue' }).state;
    }
    return { ...next, script: null };
  };

  it('of Thornhollow forget what they have given away, but only once', () => {
    const start = newGame(content, 1);
    const potions = ({ bag }: GameState): number => countOf(bag, 'potion');
    const first = visit(start, 'sorrel');
    const again = visit(first, 'sorrel');
    const later = visit({ ...again, flags: { ...again.flags, 'lamp-roots': true } }, 'sorrel');
    const last = visit(later, 'sorrel');
    expect([start, first, again, later, last].map(potions)).toEqual([0, 2, 2, 5, 5]);
  });
});
