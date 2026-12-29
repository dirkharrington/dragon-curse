import type { Page } from '@playwright/test';

/** How long to look, in milliseconds. */
export const LOOK_MS = 1000;

/** What the page has done with the graphics card. */
interface Work {
  /** How many pictures were drawn. */
  pictures: number;
  /** How many bytes of pictures are in its memory. */
  readonly bytes: number;
}

/** Counts the pictures that are drawn, and what lies in the memory of the graphics card. */
export const watchCard = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const sizes = new Map<unknown, number>();
    let last: unknown = null;
    const work = {
      pictures: 0,
      get bytes(): number {
        return [...sizes.values()].reduce((sum, size) => sum + size, 0);
      },
    };
    Object.assign(window, { work });
    type Prototype = Record<string, (this: WebGLRenderingContext, ...given: unknown[]) => unknown>;
    for (const { prototype } of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const watched = prototype as unknown as Prototype;
      const watch = (name: string, see: (gl: WebGLRenderingContext, given: unknown[]) => void): void => {
        const known = watched[name] as Prototype[string];
        watched[name] = function (...given) {
          see(this, given);
          return known.apply(this, given);
        };
      };
      for (const name of ['drawArrays', 'drawElements']) {
        watch(name, () => {
          // The time stands still until a picture is finished.
          const now = document.timeline.currentTime;
          work.pictures += now === last ? 0 : 1;
          last = now;
        });
      }
      watch('texImage2D', (gl, given) => {
        const { width, height } =
          given.length > 6
            ? { width: given[3] as number, height: given[4] as number }
            : (given[5] as { readonly width: number; readonly height: number });
        sizes.set(gl.getParameter(gl.TEXTURE_BINDING_2D), width * height * 4);
      });
      watch('deleteTexture', (_gl, [texture]) => {
        sizes.delete(texture);
      });
    }
  });

/** How many pictures are drawn in a second while nobody does anything. */
export const picturesAtRest = async (page: Page): Promise<number> => {
  await page.evaluate(() => {
    (window as unknown as { work: Work }).work.pictures = 0;
  });
  await page.waitForTimeout(LOOK_MS);
  return page.evaluate(() => (window as unknown as { work: Work }).work.pictures);
};

/** How many bytes of pictures the graphics card holds. */
export const bytesInCard = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as { work: Work }).work.bytes);
