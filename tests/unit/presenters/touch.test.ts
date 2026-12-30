import { beforeEach, describe, expect, it } from 'vitest';

import { PageNarrator } from '../../../src/game/presenters/pages/page';
import { TouchPage } from '../../../src/game/presenters/pages/touch';
import { DEFAULT_SETTINGS, touchLook, type Settings } from '../../../src/game/presenters/settings';
import { USUAL_PLACES, type TouchPlaces } from '../../../src/platform/input/touchLayout';
import { press, rows, sounds } from '../../helpers/pages';

describe('the page for the buttons on the screen', () => {
  let holder: {
    settings: Settings;
    places: TouchPlaces;
    changeSettings: (settings: Settings) => void;
    changePlaces: (places: TouchPlaces) => void;
  };
  let page: TouchPage;

  beforeEach(() => {
    holder = {
      settings: DEFAULT_SETTINGS,
      places: USUAL_PLACES,
      changeSettings: (settings) => {
        holder.settings = settings;
      },
      changePlaces: (places) => {
        holder.places = places;
      },
    };
    page = new TouchPage(holder);
  });

  it('shows how everything is', () => {
    expect(page.view.title).toBe('Touch buttons');
    expect(rows(page.view)).toEqual([
      ['Size', 'Normal'],
      ['Sides', 'Arrows left'],
      ['See-through', 'Off'],
      ['Held sideways', 'Beside the picture'],
      ['Move them', undefined],
      ['Usual buttons', undefined],
      ['Back', undefined],
    ]);
    expect(page.view.side).toBeNull();
    press(page, 'up');
    expect(page.view.detail).toBe('Touch buttons are kept as soon as you change them.');
    expect(press(page, 'confirm')).toContainEqual({ type: 'closed' });
  });

  it('changes things like any other setting', () => {
    expect(sounds(press(page, 'right'))).toEqual(['cursor']);
    press(page, 'right');
    expect(press(page, 'right')).toEqual([]);
    press(page, 'down', 'confirm', 'down', 'right', 'down', 'confirm');
    expect(rows(page.view).slice(0, 4)).toEqual([
      ['Size', 'Very large'],
      ['Sides', 'Arrows right'],
      ['See-through', 'A little'],
      ['Held sideways', 'Over the picture'],
    ]);
    expect(touchLook(holder.settings)).toEqual({
      size: 'very large',
      arrows: 'right',
      seeThrough: 'a little',
      sideways: 'over',
    });
  });

  it('lets the buttons be moved until somebody is done', () => {
    page.point('row', 4);
    expect(press(page, 'confirm')).toEqual([
      { type: 'sound', soundId: 'confirm' },
      { type: 'moving', isAllowed: true },
    ]);
    expect(page.view.question?.text).toBe(
      'Drag the arrows or the round buttons to where you want them, then tap OK.',
    );
    expect(page.view.question?.answers.items.map(({ label }) => label)).toEqual(['Done']);

    expect(sounds(page.receive('refused'))).toEqual(['bump']);
    expect(page.view.question?.text).toBe('Something else is there already, so they went back. Try another place.');
    expect(sounds(page.receive('placed'))).toEqual(['confirm']);
    expect(page.view.question?.text).toBe('There they are. Go on moving them, or tap OK.');
    expect(press(page, 'confirm')).toContainEqual({ type: 'moving', isAllowed: false });
    expect(page.view.question).toBeNull();

    press(page, 'confirm');
    expect(press(page, 'cancel')).toContainEqual({ type: 'moving', isAllowed: false });
    expect(page.view.question).toBeNull();
  });

  it.each<[string, Partial<Settings>, TouchPlaces]>([
    ['size', { touchSize: 'small' }, USUAL_PLACES],
    ['side', { touchArrows: 'right' }, USUAL_PLACES],
    ['view', { touchSeeThrough: 'a lot' }, USUAL_PLACES],
    ['place beside the picture', { touchSideways: 'over' }, USUAL_PLACES],
    ['place', {}, { ...USUAL_PLACES, sideways: { round: [0, 0] } }],
  ])('brings the usual %s back without asking, and nothing else', (_name, change, places) => {
    holder.settings = { ...DEFAULT_SETTINGS, textSpeed: 'fast', ...change };
    holder.places = places;
    page.point('row', 5);
    expect(page.view.detail).toBe('Bring back the buttons that the game began with.');
    expect(sounds(press(page, 'confirm'))).toEqual(['confirm']);
    expect(holder.settings).toEqual({ ...DEFAULT_SETTINGS, textSpeed: 'fast' });
    expect(holder.places).toEqual(USUAL_PLACES);
    expect(page.view.detail).toBe('These are the usual buttons.');
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
  });

  it('is told in words', () => {
    const narrator = new PageNarrator();
    expect(narrator.tell(page.view)).toBe(
      'Touch buttons. Size: Normal. How large the buttons are. They only grow as far as they fit. Left and right change it.',
    );
  });
});
