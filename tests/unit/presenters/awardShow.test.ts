import { describe, expect, it } from 'vitest';

import { AwardShow, type Motion, type ShowLook } from '../../../src/game/presenters/awardShow';
import { THEME } from '../../../src/game/ui/theme';

const FRAME_MS = 16;

/** One moment of a show, with everything that could be heard since the one before. */
interface Moment extends ShowLook {
  readonly ms: number;
  readonly sounds: readonly string[];
}

/** Lets a show run, and writes down every frame of it. */
const watch = (show: AwardShow, ms: number): readonly Moment[] =>
  Array.from({ length: Math.ceil(ms / FRAME_MS) }, (_none, index) => {
    const sounds = [...show.pass(FRAME_MS)];
    return { ...show.look, medals: show.look.medals.map((medal) => ({ ...medal })), ms: (index + 1) * FRAME_MS, sounds };
  });

const small = (motion: Motion = 'full'): AwardShow => new AwardShow(1, false, motion);
const big = (count = 1, motion: Motion = 'full'): AwardShow => new AwardShow(count, true, motion);

const medal = ({ medals }: Moment) => medals[0] as Moment['medals'][number];
const heard = (moments: readonly Moment[]): readonly string[] => moments.flatMap(({ sounds }) => sounds);
/** The frame in which the colours come out. */
const burstOf = (moments: readonly Moment[]): number =>
  moments.findIndex(({ sounds }) => sounds.some((id) => id !== 'award-lands'));

describe('the show at the top of the screen', () => {
  it('drops in, bounces once and flies out again', () => {
    const show = small();
    expect(show.look.away).toBe(1);
    const away = watch(show, 4100).map((moment) => moment.away);
    const landed = away.findIndex((height) => height < 0.03);
    expect(landed * FRAME_MS).toBeLessThan(300);
    const bounce = Math.max(...away.slice(landed, 40));
    // From beyond the edge it has further to go than it is high, and it must not bounce out of the screen again.
    const { small: reach, sign } = THEME.award;
    const way = reach.rays + sign.space * 2 + 40 + THEME.space.screen;
    expect(bounce * way).toBeGreaterThan(5);
    expect(bounce * way).toBeLessThanOrEqual(THEME.space.screen);
    expect(away.slice(40, 230).every((height) => height === 0)).toBe(true);
    expect(away.at(-1)).toBe(1);
    expect(show.isOver).toBe(true);
  });

  it('shows a dark shape that trembles, and then turns round into its colours', () => {
    const moments = watch(small(), 4000);
    const burst = burstOf(moments);
    expect((moments[burst] as Moment).ms).toBeGreaterThan(500);
    expect((moments[burst] as Moment).ms).toBeLessThan(800);
    moments.forEach((moment, index) => {
      expect(medal(moment).colour).toBe(index < burst ? 0 : 1);
    });
    const before = moments.slice(0, burst);
    expect(new Set(before.map((moment) => Math.sign(medal(moment).aside)))).toEqual(new Set([-1, 0, 1]));
    expect(Math.min(...moments.map((moment) => medal(moment).width))).toBeLessThan(0.2);
    // It is all there before and after.
    expect(medal(moments[0] as Moment).width).toBe(1);
    expect(moments.slice(burst + 12).every((moment) => medal(moment).width === 1 && medal(moment).aside === 0)).toBe(true);
  });

  it('lights up exactly once', () => {
    const lights = watch(small(), 4000).map((moment) => medal(moment).light);
    const rises = lights.filter((light, index) => light > (lights[index - 1] ?? 0));
    expect(rises).toHaveLength(1);
    expect(Math.max(...lights)).toBeGreaterThan(0.7);
    expect(lights.at(-1)).toBe(0);
  });

  it('writes the name once the colours are out, and leaves time to read it', () => {
    const moments = watch(small(), 4000);
    const burst = burstOf(moments);
    expect(moments.slice(0, burst).every(({ letters }) => letters === 0)).toBe(true);
    const whole = moments.findIndex(({ letters }) => letters === 1);
    expect(whole).toBeGreaterThan(burst);
    expect(moments.slice(whole).every(({ letters }) => letters === 1)).toBe(true);
    expect((moments.length - whole) * FRAME_MS).toBeGreaterThan(2400);
  });

  it('writes one letter after the other', () => {
    const show = small();
    const names = Array.from({ length: 250 }, () => (show.pass(FRAME_MS), show.written('New Soles')));
    expect([...new Set(names)]).toEqual(['', 'N', 'Ne', 'New', 'New ', 'New S', 'New So', 'New Sol', 'New Sole', 'New Soles']);
  });

  it('spreads a ring, rays, a glint and sparks, and clears all of them away', () => {
    const moments = watch(small(), 4000);
    const burst = burstOf(moments);
    for (const part of ['ring', 'rays', 'glint', 'sparks'] as const) {
      const values = moments.map((moment) => moment[part]);
      expect(values.slice(0, burst).every((value) => value === 0), part).toBe(true);
      expect(Math.max(...values), part).toBeGreaterThan(0.9);
      expect(values.at(-1), part).toBe(0);
    }
    const turns = moments.map(({ turn }) => turn);
    expect(turns.every((turn, index) => turn >= (turns[index - 1] ?? 0))).toBe(true);
  });

  it('has one fanfare', () => {
    expect(heard(watch(small(), 5000))).toEqual(['award']);
  });

  it('says how much of its time has passed', () => {
    const show = small();
    expect(show.share).toBe(0);
    show.pass(2000);
    expect(show.share).toBeCloseTo(0.5);
    show.pass(9000);
    expect(show.share).toBe(1);
  });
});

describe('the big show', () => {
  it('lets the picture fall, land and burst, and stays', () => {
    const show = big();
    const moments = watch(show, 20_000);
    expect(moments[0]?.away).toBe(0);
    expect(medal(moments[0] as Moment).height).toBe(1);
    const heights = moments.map((moment) => medal(moment).height);
    const landing = moments.findIndex(({ sounds }) => sounds.includes('award-lands'));
    expect(heights[landing]).toBeLessThan(0.1);
    expect(heights.at(-1)).toBe(0);
    expect(heard(moments)).toEqual(['award-lands', 'award-grand']);
    expect(show.isOver).toBe(false);
    expect(show.isStanding).toBe(true);
  });

  it('comes to rest after a few seconds', () => {
    const show = big();
    const early = watch(show, 4000);
    expect((early.at(-1) as Moment).turn).toBeGreaterThan((early.at(-20) as Moment).turn);
    watch(show, 2500);
    const [first, ...others] = watch(show, 1000).map(({ ms: _ms, ...look }) => look);
    expect(first).toMatchObject({ rays: 1, letters: 1, ring: 0, sparks: 0, glint: 0 });
    others.forEach((look) => {
      expect(look).toEqual(first);
    });
  });

  it('lets several land one after the other, and burst together', () => {
    const moments = watch(big(5), 8000);
    expect(heard(moments)).toEqual([...Array.from({ length: 5 }, () => 'award-lands'), 'award-grand']);
    const landings = moments.flatMap(({ sounds, ms }) => (sounds.includes('award-lands') ? [ms] : []));
    expect(new Set(landings).size).toBe(5);
    for (const { medals } of moments) {
      expect(new Set(medals.map(({ colour }) => colour)).size).toBe(1);
    }
  });

  it('does not take much longer for eighteen than for five', () => {
    const until = (count: number): number => burstOf(watch(big(count), 8000)) * FRAME_MS;
    expect(until(18)).toBeLessThan(2900);
    expect(until(18) - until(5)).toBeLessThan(1400);
  });

  it('jumps to its end at the first press, and closes at the next', () => {
    const show = big(5);
    show.pass(500);
    expect(show.press()).toBe(false);
    expect(show.isStanding).toBe(true);
    // The landings that were left out make no noise any more, but the fanfare belongs to it.
    expect(show.pass(FRAME_MS)).toEqual(['award-grand']);
    expect(show.look).toMatchObject({ letters: 1 });
    expect(show.look.medals.every(({ height, colour }) => height === 0 && colour === 1)).toBe(true);
    expect(show.press()).toBe(true);
  });

  it('does not play the fanfare twice when somebody presses after it', () => {
    const show = big();
    const played = heard(watch(show, 1400));
    expect(played).toContain('award-grand');
    expect(show.press()).toBe(false);
    expect(heard(watch(show, 500))).toEqual([]);
  });

  it('does not notice a press that was meant for something else', () => {
    for (const motion of ['full', 'none'] as const) {
      const show = big(1, motion);
      show.pass(200);
      expect(show.press()).toBe(false);
      expect(show.isStanding).toBe(motion === 'none');
    }
  });

  it('counts as seen once everything is there', () => {
    const show = big();
    show.pass(900);
    expect(show.share).toBe(0);
    show.press();
    expect(show.share).toBe(1);
  });
});

describe('a show for people who like it quiet', () => {
  it('neither shakes nor flashes nor throws sparks', () => {
    for (const show of [small('gentle'), big(3, 'gentle')]) {
      const moments = watch(show, 3700);
      for (const { ring, glint, sparks, turn, medals } of moments) {
        expect({ ring, glint, sparks, turn }).toEqual({ ring: 0, glint: 0, sparks: 0, turn: 0 });
        expect(medals.every(({ aside, width, light }) => aside === 0 && width === 1 && light === 0)).toBe(true);
      }
      const colours = moments.map((moment) => medal(moment).colour);
      expect(colours.some((colour) => colour > 0.2 && colour < 0.8)).toBe(true);
      expect(colours.at(-1)).toBe(1);
      expect(Math.max(...moments.map(({ rays }) => rays))).toBe(1);
    }
  });

  it('slides in without a bounce', () => {
    const away = watch(small('gentle'), 3700).map((moment) => moment.away);
    expect(away.every((height, index) => height <= (away[index - 1] ?? 1))).toBe(true);
    const heights = watch(big(1, 'gentle'), 3700).map((moment) => medal(moment).height);
    expect(heights.every((height, index) => height <= (heights[index - 1] ?? 1))).toBe(true);
  });

  it('stands still from the first moment for those who asked their device for that', () => {
    for (const show of [small('none'), big(3, 'none')]) {
      const [first, ...others] = watch(show, 2600).map(({ ms: _ms, sounds: _sounds, ...look }) => look);
      expect(first).toMatchObject({ away: 0, letters: 1, rays: 1, turn: 0, ring: 0, glint: 0, sparks: 0 });
      expect(first?.medals.every(({ height, width, colour }) => height === 0 && width === 1 && colour === 1)).toBe(true);
      others.forEach((look) => {
        expect(look).toEqual(first);
      });
    }
  });

  it('still has its fanfare then, and goes away by itself', () => {
    const show = small('none');
    expect(heard(watch(show, 4000))).toEqual(['award']);
    expect(show.isOver).toBe(true);
    expect(show.look.away).toBe(1);
    expect(heard(watch(big(5, 'none'), 1000))).toEqual(['award-grand']);
  });
});

describe('the map behind a big show', () => {
  it('becomes dark before the first picture lands, or is dark at once', () => {
    const veils = watch(big(), 600).map(({ veil }) => veil);
    expect(veils[0]).toBeLessThan(0.2);
    expect(veils.findIndex((veil) => veil === 1) * FRAME_MS).toBeLessThan(250);
    expect(big(1, 'none').look.veil).toBe(1);
  });

  it('only shakes for a single picture, and never with gentle effects or no motion', () => {
    expect(big().isHeavy).toBe(true);
    expect([big(2), big(1, 'gentle'), big(1, 'none'), small()].map(({ isHeavy }) => isHeavy)).toEqual([false, false, false, false]);
  });
});
