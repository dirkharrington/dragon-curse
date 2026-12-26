import { describe, expect, it } from 'vitest';

import { buildContent } from '../../tools/content/build';
import { complaints, weigh } from '../../tools/play/trials';

describe('the fights', () => {
  it('are neither too hard nor too easy', () => {
    expect(complaints(weigh(buildContent(), { boss: 1000, wild: 200 }))).toEqual([]);
  });
});
