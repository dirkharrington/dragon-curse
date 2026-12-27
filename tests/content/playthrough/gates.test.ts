import { expect, it } from 'vitest';

import { buildContent } from '../../../tools/content/build';
import { Robot } from '../../../tools/play/robot';
import { follow, ROUTES } from '../../../tools/play/routes';
import { findWay } from '../../../tools/play/way';

const content = buildContent();

/** What lies behind each boss of the story: nobody may walk there before the boss is beaten. */
const BEHIND: Readonly<Record<string, string>> = {
  gnawbrand: 'vale',
  'halvard-near': 'thornwood',
  bramble: 'grey-coast',
  'keeper-near-3': 'grey-sound',
  ironmaw: 'desert',
  'sphinx-2': 'noon-forge',
};

it('no boss of the story can be walked around', () => {
  const robot = new Robot(content, 1);
  const passed: string[] = [];
  const open: string[] = [];
  for (const stop of ROUTES[0]?.stops ?? []) {
    const boss = 'visit' in stop ? stop.visit : '';
    const behind = BEHIND[boss];
    if (behind !== undefined) {
      expect(content.maps).toHaveProperty(behind);
      passed.push(boss);
      if (findWay(content, robot.state, ({ mapId }) => mapId === behind) !== null) {
        open.push(`${behind} before ${boss}`);
      }
    }
    follow(robot, { stops: [stop] });
  }
  expect(passed).toEqual(Object.keys(BEHIND));
  expect(open).toEqual([]);
});
