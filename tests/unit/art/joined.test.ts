import { expect, it } from 'vitest';

import { joinFiles } from '../../../tools/art/joined';

it('puts files behind one another and says where each of them is', () => {
  const files = { one: Buffer.from('dragon'), none: Buffer.alloc(0), two: Buffer.from('curse') };
  const { file, places } = joinFiles(files);
  expect(file.toString()).toBe('dragoncurse');
  expect(places).toEqual({ one: [0, 6], none: [6, 6], two: [6, 11] });
});
