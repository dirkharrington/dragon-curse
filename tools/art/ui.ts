import { Canvas } from './canvas';

/** Small pictures for menus and effects. */
export function buildUi(): Record<string, Canvas> {
  return {
    'ui/cursor': new Canvas(8, 9).letters(
      ['kk......', 'kfkk....', 'kfFfkk..', 'kfFFFfkk', 'kfFFfkk.', 'kfFfkk..', 'kffk....', 'kkk.....', 'k.......'],
      { k: 'ink', f: 'fire3', F: 'fire4' },
    ),
    'ui/more': new Canvas(9, 6).letters(
      ['kkkkkkkkk', 'kFFFFFFfk', '.kFFFFfk.', '..kFFfk..', '...kfk...', '....k....'],
      { k: 'ink', f: 'fire3', F: 'fire4' },
    ),
    'ui/talk': new Canvas(13, 12).letters(
      [
        '.kkkkkkkkkkk.',
        'kwwwwwwwwwwwk',
        'kwwwwwwwwwwwk',
        'kwwkwwkwwkwwk',
        'kwwkwwkwwkwwk',
        'kwwwwwwwwwwwk',
        'ksssssssssssk',
        '.kkkkwwskkkk.',
        '....kwsk.....',
        '....ksk......',
        '....kk.......',
        '....k........',
      ],
      { k: 'ink', w: 'stone4', s: 'stone3' },
    ),
    'ui/shadow': new Canvas(14, 5).ellipse(7, 2.5, 6.5, 2.2, 'leaf0'),
  };
}
