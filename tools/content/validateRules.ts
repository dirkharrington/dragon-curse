import type { GameContent } from '../../src/content/types';
import { movesOf } from '../../src/core/battle/battle';
import { ATTACK } from '../../src/core/battle/effects';
import type { Item } from '../../src/core/items/bag';
import type { ArtFacts } from './validate';

/** A part of the content that others can refer to. */
type Table = 'items' | 'skills' | 'enemies' | 'zones' | 'shops' | 'heroes';

const NAMES: Readonly<Record<Table, string>> = {
  items: 'item',
  skills: 'skill',
  enemies: 'enemy',
  zones: 'zone',
  shops: 'shop',
  heroes: 'hero',
};

/**
 * Checks everything that battles, shops and the party need: that whatever is
 * named exists, and that whatever exists is used. Returns one line for each problem.
 */
export function findRuleProblems(
  content: GameContent,
  art: ArtFacts,
  checkText: (where: string, text: string) => void,
): readonly string[] {
  const problems: string[] = [];
  const used: Record<Table, Set<string>> = {
    items: new Set(),
    skills: new Set([ATTACK]),
    enemies: new Set(),
    zones: new Set(),
    shops: new Set(),
    heroes: new Set(content.startingParty),
  };
  const report = (where: string, what: string): void => {
    problems.push(`${where}: ${what}`);
  };
  const use = (where: string, table: Table, id: string): void => {
    used[table].add(id);
    if (!Object.hasOwn(content[table], id)) {
      report(where, `names the ${NAMES[table]} "${id}", which does not exist`);
    }
  };
  const checkBackground = (where: string, background: string): void => {
    if (!art.backgrounds.has(background)) {
      report(where, `is fought on "${background}", which nobody has painted`);
    }
  };
  /** Something that has to be gear, for the place where it is worn. */
  const checkGear = (where: string, itemId: string, slot: string | null): void => {
    use(where, 'items', itemId);
    const item = items[itemId];
    if (item !== undefined && (item.kind !== 'gear' || (slot !== null && item.slot !== slot))) {
      report(where, `cannot wear "${itemId}"${slot === null ? '' : ` as ${slot}`}`);
    }
  };
  const { items, skills, enemies, zones, shops, heroes, maps, scripts, forge } = content;
  /** Those who only ever help somebody else. Nobody sees them, and they plan nothing. */
  const helpers = new Set<string>();

  for (const [id, script] of Object.entries(scripts)) {
    for (const line of script) {
      const where = `script ${id}`;
      if (line.op === 'give') {
        used.items.add(line.itemId);
      }
      if (line.op === 'take') {
        use(where, 'items', line.itemId);
      }
      if (line.op === 'reforge') {
        checkGear(where, line.from, null);
        checkGear(where, line.to, null);
      }
      if (line.op === 'join') {
        use(where, 'heroes', line.heroId);
      }
      if (line.op === 'shop') {
        use(where, 'shops', line.shopId);
      }
      if (line.op === 'battle') {
        [line.foes, ...(line.more ?? [])].flat().forEach((foe) => {
          use(where, 'enemies', foe);
        });
        checkBackground(where, line.background);
        if (line.helper !== undefined) {
          checkText(where, line.helper.nears);
          use(where, 'enemies', line.helper.enemyId);
          helpers.add(line.helper.enemyId);
        }
      }
    }
  }

  for (const map of Object.values(maps)) {
    for (const [terrain, zone] of Object.entries(map.zones)) {
      use(`map ${map.id}`, 'zones', zone);
      if (!map.terrain.includes(terrain)) {
        report(`map ${map.id}`, `has creatures on "${terrain}", but none of that ground`);
      }
    }
  }

  for (const zone of Object.values(zones)) {
    checkBackground(`zone ${zone.id}`, zone.background);
    zone.groups.flatMap(({ foes }) => foes).forEach((foe) => {
      use(`zone ${zone.id}`, 'enemies', foe);
    });
  }

  for (const enemy of Object.values(enemies)) {
    const where = `enemy ${enemy.id}`;
    checkText(where, enemy.name + enemy.about);
    const moves = movesOf(enemy);
    if (helpers.has(enemy.id)) {
      moves.forEach(({ skillId, every, below }) => {
        use(where, 'skills', skillId);
        const plans = skills[skillId]?.effects.some(({ type }) => type === 'windUp' || type === 'borrow');
        if (plans === true || every !== undefined || below !== undefined) {
          report(where, `only helps, and cannot plan "${skillId}"`);
        }
      });
      continue;
    }
    const { drawnAs = enemy.id } = enemy;
    if (!art.enemyPictures.has(drawnAs)) {
      report(where, 'has no picture');
    }
    moves.forEach(({ skillId }) => {
      use(where, 'skills', skillId);
    });
    enemy.phases?.list.forEach(({ background, picture, high, nears, begins }) => {
      if (picture !== undefined && !art.enemyPictures.has(picture)) {
        report(where, `turns into "${picture}", which nobody has painted`);
      }
      const inTheAir = `${picture ?? drawnAs}-high`;
      if (high !== undefined && !art.enemyPictures.has(inTheAir)) {
        report(where, `has no picture "${inTheAir}" for when it is in the air`);
      }
      checkBackground(where, background);
      checkText(where, nears + begins);
    });
    const { plates, riddles, thief, lesson, rises, heats, yields = '' } = enemy;
    checkText(where, yields + (rises?.says ?? '') + (heats === undefined ? '' : heats.grows + heats.cools));
    if (lesson !== undefined) {
      checkText(where, lesson.begins + lesson.rounds.map(({ says, how }) => says + how).join(''));
      Object.keys(lesson.bag).forEach((itemId) => {
        use(where, 'items', itemId);
      });
      if (lesson.rounds.some(({ due }, index) => due === 'flee' && index + 1 < lesson.rounds.length)) {
        report(where, 'teaches how to flee before the lesson is over');
      }
      const drinks = lesson.rounds.filter(({ due }) => due === 'items').length;
      if (drinks > Object.values(lesson.bag).reduce((sum, count) => sum + count, 0)) {
        report(where, 'teaches how to use a thing, and has none in the bag');
      }
    }
    if (thief !== undefined) {
      const said = Object.values(thief.words).map(({ nears, goes }) => nears + goes);
      checkText(where, thief.returns + said.join(''));
    }
    // A hero who loses three turns has to have had the chance to do something about it.
    moves.forEach(({ skillId }) => {
      const freezes = skills[skillId]?.effects.some(
        (effect) => effect.type === 'afflict' && effect.status === 'frozen',
      );
      if (freezes === true) {
        report(where, `freezes somebody with "${skillId}" and without a warning`);
      }
    });
    if (plates !== undefined) {
      for (let left = 0; left < plates.count; left += 1) {
        if (!art.enemyPictures.has(`${drawnAs}-${left}`)) {
          report(where, `has no picture for ${left} plates`);
        }
      }
      if (plates.count * plates.blocks >= 1) {
        report(where, 'cannot be hurt behind all of its plates');
      }
    }
    if (riddles !== undefined) {
      checkText(where, riddles.right.says + riddles.wrong.says);
      riddles.list.forEach(({ question, answers, right }) => {
        checkText(where, question + answers.join(''));
        if (answers[right] === undefined) {
          report(where, `asks "${question}", which has no right answer`);
        }
      });
    }
    if (enemy.drop !== null) {
      use(where, 'items', enemy.drop.itemId);
    }
    const warns = moves.some(({ skillId }) =>
      skills[skillId]?.effects.some(({ type }) => type === 'windUp'),
    );
    if (enemy.isBoss && !warns) {
      report(where, 'is a boss without a warning before its biggest attack');
    }
  }

  for (const skill of Object.values(skills)) {
    checkText(`skill ${skill.id}`, skill.name + skill.description + skill.says);
    for (const effect of skill.effects) {
      if (effect.type === 'windUp') {
        use(`skill ${skill.id}`, 'skills', effect.next);
      }
    }
  }

  for (const hero of Object.values(heroes)) {
    const where = `hero ${hero.id}`;
    hero.skills.forEach(({ skillId }) => {
      use(where, 'skills', skillId);
    });
    for (const [slot, itemId] of Object.entries(hero.gear)) {
      checkGear(where, itemId, slot);
    }
  }
  for (const id of content.startingParty) {
    if (!Object.hasOwn(heroes, id)) {
      report('start', `begins with the hero "${id}", who does not exist`);
    }
  }

  for (const shop of Object.values(shops)) {
    const where = `shop ${shop.id}`;
    checkText(where, shop.name);
    for (const itemId of shop.stock) {
      use(where, 'items', itemId);
      const item: Item | undefined = items[itemId];
      if (item?.price === null) {
        report(where, `sells "${itemId}", which has no price`);
      }
    }
  }

  for (const { materials } of [...forge.upgrades, ...forge.tempers.map(({ price }) => price)]) {
    for (const itemId of Object.keys(materials)) {
      use('forge', 'items', itemId);
      const item = items[itemId];
      if (item !== undefined && item.kind !== 'material') {
        report('forge', `cannot work with "${itemId}"`);
      }
    }
  }

  for (const item of Object.values(items)) {
    checkText(`item ${item.id}`, item.name + item.description);
    if (item.kind === 'gear' && item.look !== undefined && !art.characterSprites.has(item.look)) {
      report(`item ${item.id}`, `makes somebody look like "${item.look}", which nobody has drawn`);
    }
  }

  for (const table of Object.keys(NAMES) as Table[]) {
    for (const id of Object.keys(content[table])) {
      if (!used[table].has(id)) {
        report(`${NAMES[table]} ${id}`, 'is never used');
      }
    }
  }
  return problems;
}
