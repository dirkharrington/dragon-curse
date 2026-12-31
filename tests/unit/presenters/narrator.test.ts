import { describe, expect, it } from 'vitest';

import { DialogueModel } from '../../../src/game/presenters/dialogue';
import { Narrator } from '../../../src/game/presenters/narrator';

const make = () => {
  const narrator = new Narrator();
  const dialogue = new DialogueModel({}, 1000);
  return { narrator, dialogue, finish: () => dialogue.update(1, Infinity) };
};

describe('the narrator', () => {
  it('says every page once, and falls silent at the end', () => {
    const { narrator, dialogue } = make();
    expect(narrator.tell(null, dialogue)).toBeNull();
    dialogue.show({ speaker: 'Pip', text: 'Hello.' });
    expect(narrator.tell(null, dialogue)).toBe('Pip: Hello.');
    expect(narrator.tell(null, dialogue)).toBeNull();
    dialogue.close();
    expect(narrator.tell(null, dialogue)).toBe('');
  });

  it('says what was won once the box is gone', () => {
    const { narrator, dialogue } = make();
    dialogue.show({ speaker: 'Pip', text: 'Hello.' });
    narrator.tell(null, dialogue);
    dialogue.close();
    expect(narrator.tell('Award: One Coin', dialogue)).toBe('Award: One Coin');
    expect(narrator.tell(null, dialogue)).toBeNull();
  });

  it('names a new place, together with what is said there', () => {
    const { narrator, dialogue } = make();
    expect(narrator.tell('Hearthmere', dialogue)).toBe('Hearthmere');
    dialogue.show({ speaker: null, text: 'It is cold.' });
    expect(narrator.tell('Frostgate', dialogue)).toBe('Frostgate. It is cold.');
    // Nothing here is an answer, so there is no question to go with it.
    expect(narrator.tell('Saltwick', dialogue)).toBe('Saltwick');
    expect(narrator.about).toBe('');
  });

  it('repeats a question with its first answer, and then says only the answers', () => {
    const { narrator, dialogue, finish } = make();
    dialogue.show({ speaker: null, text: 'Well?', options: ['Yes', 'No'] });
    expect(narrator.tell(null, dialogue)).toBe('Well?');
    finish();
    expect(narrator.tell(null, dialogue)).toBe('Well?: Yes');
    expect(narrator.about).toBe('');
    dialogue.menu?.move(1);
    expect(narrator.tell(null, dialogue)).toBe('No');
    expect(narrator.about).toBe('Well?');
    expect(narrator.tell(null, dialogue)).toBeNull();
  });
});
