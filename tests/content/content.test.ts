import { describe, expect, it } from 'vitest';

import { CHARACTERS } from '../../src/content/characters';
import { TERRAINS } from '../../src/content/terrains';
import { STATUS_WORDS } from '../../src/game/presenters/party';
import { ItemsPage } from '../../src/game/presenters/pages/items';
import type { Page } from '../../src/game/presenters/pages/page';
import { SkillsPage } from '../../src/game/presenters/pages/skills';
import { Session } from '../../src/game/presenters/session';
import { measure, wrap } from '../../src/game/presenters/text';
import { planGround } from '../../src/game/presenters/tiles';
import { THEME } from '../../src/game/ui/theme';
import { newHero, newPiece, xpForLevel } from '../../src/core/party/hero';
import { newGame } from '../../src/core/state/state';
import { drawSprites } from '../../tools/art/build';
import { artFacts } from '../../tools/art/facts';
import { fontWidths, GLYPHS } from '../../tools/art/font';
import { buildTiles } from '../../tools/art/tiles';
import { buildContent } from '../../tools/content/build';
import { findProblems } from '../../tools/content/validate';

const content = buildContent();
const sprites = drawSprites();
const { sheet } = buildTiles();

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

  it('has a ground picture for every terrain', () => {
    expect(TERRAINS.map(({ id }) => id).filter((id) => sheet[id] === undefined)).toEqual([]);
    for (const map of Object.values(content.maps)) {
      expect(planGround(map, sheet).rows).toHaveLength(map.height);
    }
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
    expect(Object.values(content.sounds).every(({ loop, seconds }) => !loop && seconds < 3)).toBe(true);
  });
});

describe('the words of the game', () => {
  const widths = fontWidths(GLYPHS);
  const { page, message } = { page: THEME.page, message: THEME.battle.message };
  const padding = THEME.space.window * 2;
  const linesOf = (text: string, width: number): number => wrap(text, widths, width - padding).length;

  /** Everything a page can say about its lines. */
  const details = (shown: Page): string[] =>
    shown.view.tabs.flatMap((_tab, index) => {
      shown.point('tab', index);
      return (shown.view.list?.items ?? []).map(({ detail, reason }) => reason ?? detail);
    });

  it('fit into the window at the bottom of a page', () => {
    const items = Object.values(content.items);
    const state = {
      ...newGame(content, 1),
      party: Object.keys(content.heroes).map((id) => ({
        ...newHero(content, id),
        xp: xpForLevel(50),
        mp: 0,
      })),
      bag: Object.fromEntries(items.map(({ id }) => [id, 1])),
      armoury: items.filter(({ kind }) => kind === 'gear').map(({ id }) => newPiece(id)),
    };
    const session = new Session(content, state);
    const texts = [...details(new ItemsPage(session)), ...details(new SkillsPage(session))];
    expect(texts.filter((text) => linesOf(text, page.detail.width) > 3)).toEqual([]);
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
  it('have names that fit in front of their health', () => {
    const room = THEME.battle.party.name - THEME.space.gap;
    const widths = fontWidths(GLYPHS);
    for (const { name } of Object.values(content.heroes)) {
      expect(measure(name, widths), name).toBeLessThanOrEqual(room);
    }
  });
});

describe('everything that can be owned', () => {
  /** Materials that only later chapters bring. Until then they keep gear at +3. */
  const STILL_TO_COME = ['heartwood', 'sunsteel'];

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
    const missing = Object.keys(content.items).filter((id) => !sources.has(id));
    expect(missing.sort()).toEqual(STILL_TO_COME);
  });
});

describe('the enemies', () => {
  const groups = [
    ...Object.values(content.zones).flatMap(({ groups }) => groups.map(({ foes }) => foes)),
    ...Object.values(content.scripts).flatMap((script) =>
      script.flatMap((line) => (line.op === 'battle' ? [line.foes] : [])),
    ),
  ];

  it('never cause more at once than there is room for next to a hero', () => {
    const widths = fontWidths(GLYPHS);
    // A warning causes nothing itself, but the blow that follows may.
    const wordsFor = (skillId: string): readonly string[] =>
      (content.skills[skillId]?.effects ?? []).flatMap((effect) => {
        if (effect.type === 'windUp') {
          return wordsFor(effect.next);
        }
        return effect.type === 'afflict' ? [STATUS_WORDS[effect.status]] : [];
      });
    for (const foes of groups) {
      const statuses = foes
        .flatMap((id) => content.enemies[id]?.moves ?? [])
        .flatMap(({ skillId }) => wordsFor(skillId));
      const all = [...new Set(statuses)].join(' ');
      expect(measure(all, widths), `${foes.join()}: ${all}`).toBeLessThanOrEqual(
        THEME.battle.party.ailments,
      );
    }
  });

  it('stand next to each other on the screen, all of them', () => {
    const { room, gap } = THEME.battle;
    for (const foes of groups) {
      const width = foes.reduce((sum, id) => sum + (sprites[`enemy/${id}`]?.width ?? Infinity), 0);
      expect(width + gap * (foes.length - 1), foes.join()).toBeLessThanOrEqual(room);
    }
  });
});
