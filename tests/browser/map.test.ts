import Phaser from 'phaser';
import { afterEach, describe, expect, it } from 'vitest';

import type { GameState } from '../../src/core/state/state';
import { SCENES } from '../../src/game/scenes/keys';
import { ChartView } from '../../src/game/ui/chartView';
import { Play } from './play';

let play: Play;

afterEach(async () => {
  await play.close();
});

type Things = readonly Phaser.GameObjects.GameObject[];

const inside = (things: Things): Things =>
  things.flatMap((thing) => [thing, ...inside(thing instanceof Phaser.GameObjects.Container ? thing.list : [])]);

const charts = (): readonly ChartView[] =>
  inside(play.phaser.scene.getScene(SCENES.page).children.list).filter((thing) => thing instanceof ChartView);

const images = (chart: ChartView): readonly Phaser.GameObjects.Image[] =>
  chart.list.filter((thing) => thing instanceof Phaser.GameObjects.Image);

const named = (chart: ChartView, name: string): readonly Phaser.GameObjects.Image[] =>
  images(chart).filter(({ frame }) => frame.name === `ui/map-${name}`);

/** Opens the map from the menu, where it stands below the journal. */
const openMap = async (state: Partial<GameState>): Promise<ChartView> => {
  play = await Play.open({ state });
  await play.press('cancel');
  await play.hears('Menu');
  await play.press('down', 'down', 'down', 'down');
  await play.hears('Map. Where you are, and where you have been.');
  await play.press('confirm');
  await play.hears('. Here. ');
  const [chart] = charts();
  if (chart === undefined) {
    throw new Error('There is no map on the page');
  }
  return chart;
};

const VILLAGE: Partial<GameState> = { position: { mapId: 'hearthmere', x: 28, y: 14, facing: 'down' } };

describe('the map', () => {
  it('has a key of its own, which opens it and closes it from anywhere on it', async () => {
    play = await Play.open({ state: VILLAGE });
    await play.press('map');
    await play.hears('Map. Aldermere Vale. Here.');
    await play.press('right');
    await play.hears('Everywhere. Aldermere Vale');
    await play.press('confirm');
    await play.hears('Hearthmere: Here. ');
    await play.press('map');
    await play.until(() => play.isActive('field') && !play.isActive('page'));
    // The menu does not know the key. Nothing opens above it.
    await play.press('cancel');
    await play.hears('Menu');
    await play.press('map');
    expect(play.isActive('page')).toBe(true);
    expect(play.spoken.at(-1)).toContain('Menu');
  });

  it('shows the place with a frame that follows the cursor', async () => {
    const chart = await openMap(VILLAGE);
    await play.hears('Map. Aldermere Vale. Here.');
    const [picture] = images(chart) as [Phaser.GameObjects.Image];
    const { width, height } = play.services.content.maps['hearthmere'] ?? { width: 0, height: 0 };
    expect([picture.frame.width, picture.frame.height]).toEqual([width, height]);
    // Every dot has the same size, and all of them fit.
    expect(Number.isInteger(picture.scale)).toBe(true);
    expect(picture.displayWidth).toBeLessThanOrEqual(164);
    expect(picture.displayHeight).toBeLessThanOrEqual(140);
    expect(named(chart, 'you')).toHaveLength(1);

    const [frame] = named(chart, 'frame') as [Phaser.GameObjects.Image];
    const marks = images(chart).filter((image) => image !== picture && image !== frame && image.frame.name !== 'ui/map-you');
    expect(marks.length).toBeGreaterThan(2);
    expect(frame.visible).toBe(true);
    expect([frame.x, frame.y]).toEqual([marks[0]?.x, marks[0]?.y]);
    await play.press('down');
    // The picture stays, and only the frame moves on.
    expect(charts()).toEqual([chart]);
    expect([frame.x, frame.y]).toEqual([marks[1]?.x, marks[1]?.y]);
  });

  it('does not hide the door that somebody has just come out of', async () => {
    const chart = await openMap({ position: { mapId: 'hearthmere', x: 26, y: 9, facing: 'down' } });
    const [pin] = named(chart, 'you') as [Phaser.GameObjects.Image];
    expect([pin.flipY, pin.originY]).toEqual([true, 0]);
    await play.close();
    // With nothing above it, it stands on its tip.
    const [other] = named(await openMap(VILLAGE), 'you') as [Phaser.GameObjects.Image];
    expect([other.flipY, other.originY]).toEqual([false, 1]);
    await play.close();
    // Between two marks it can only hide one of them, whichever way it points.
    const between = await openMap({ position: { mapId: 'saltwick', x: 20, y: 12, facing: 'down' } });
    expect((named(between, 'you')[0] as Phaser.GameObjects.Image).flipY).toBe(false);
  });

  it('leaves dark what nobody has seen', async () => {
    const chart = await openMap(VILLAGE);
    const [picture] = images(chart) as [Phaser.GameObjects.Image];
    const at = (x: number, y: number): number => {
      const { color } = play.phaser.textures.getPixel(x, y, 'chart') as Phaser.Display.Color;
      return color;
    };
    const { width, height } = picture.frame;
    const seen = play.game.session.state.seen['hearthmere'];
    expect(seen).toBeDefined();
    expect(at(28, 14)).not.toBe(at(0, 0));
    expect(at(0, 0)).toBe(at(width - 1, height - 1));
  });

  it('is opened by a click on a line, and closed by one on the way back', async () => {
    await openMap(VILLAGE);
    await play.press('right');
    await play.hears('Everywhere. Aldermere Vale');
    expect(charts()).toEqual([]);
    expect(play.phaser.textures.exists('chart')).toBe(false);
    await play.click(60, 48);
    await play.hears('Hearthmere: Here');
    // Without marks to choose from there is nothing to frame.
    const [chart] = charts() as [ChartView];
    expect(named(chart, 'frame')[0]?.visible).toBe(false);
    await play.press('cancel');
    await play.hears('Aldermere Vale');
    await play.press('cancel');
    await play.hears('Menu');
  });

  it('is a line and no picture where the paths do not stay where they are', async () => {
    play = await Play.open({ state: { position: { mapId: 'paths-stones', x: 10, y: 10, facing: 'up' } } });
    await play.press('cancel', 'down', 'down', 'down', 'down', 'confirm');
    await play.hears('By the time the ink is dry');
    expect(charts()).toEqual([]);
  });

  it('is as small as it has to be for a large place, and not too large for a small one', async () => {
    const zoomOf = async (state: Partial<GameState>): Promise<number> => {
      const [picture] = images(await openMap(state)) as [Phaser.GameObjects.Image];
      return picture.scale;
    };
    expect(await zoomOf({ position: { mapId: 'vale', x: 52, y: 22, facing: 'right' }, flags: { 'king-cursed': true, 'sent-east': true } })).toBe(2);
    await play.close();
    expect(await zoomOf({ position: { mapId: 'inn', x: 5, y: 5, facing: 'up' } })).toBe(6);
  });
});

describe('the menu', () => {
  it('has all of its lines in sight, with nothing to look for further down', async () => {
    play = await Play.open({ state: { ...VILLAGE, bag: { 'minor-potion': 1 } } });
    await play.press('cancel', 'up');
    await play.hears('Back to title');
    const arrows = inside(play.phaser.scene.getScene(SCENES.page).children.list).filter(
      (thing) => thing instanceof Phaser.GameObjects.Image && thing.frame.name === 'ui/more' && thing.visible,
    );
    expect(arrows).toEqual([]);
    // The last line can be clicked where it is.
    await play.click(60, 48);
    await play.hears('Minor Potion');
  });
});
