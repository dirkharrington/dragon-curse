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
    'ui/target': new Canvas(15, 11).letters(
      [
        '.kkkkkkkkkkkkk.',
        'kkFFFFFFFFFFfkk',
        'kFFFFFFFFFFFffk',
        'kkFFFFFFFFFFfkk',
        '.kkFFFFFFFFfkk.',
        '..kkFFFFFFfkk..',
        '...kkFFFFfkk...',
        '....kkFFfkk....',
        '.....kkfkk.....',
        '......kkk......',
        '.......k.......',
      ],
      { k: 'ink', f: 'fire2', F: 'fire4' },
    ),
    'ui/back': new Canvas(6, 9).letters(
      ['....kk', '...kFk', '..kFfk', '.kFFfk', 'kFFFfk', '.kFFfk', '..kFfk', '...kfk', '....kk'],
      { k: 'ink', f: 'fire3', F: 'fire4' },
    ),
    'ui/warning': new Canvas(7, 13).letters(
      [
        '.kkkkk.',
        'kFFFffk',
        'kFFFffk',
        'kFFFffk',
        'kFFFffk',
        '.kFFfk.',
        '.kFFfk.',
        '.kFFfk.',
        '..kkk..',
        '.kffkk.',
        'kFFFffk',
        'kFFFffk',
        '.kkkkk.',
      ],
      { k: 'ink', f: 'fire2', F: 'fire4' },
    ),
    'ui/shield': new Canvas(11, 13).letters(
      [
        'kkkkkkkkkkk',
        'kwwwwswwssk',
        'kwsssfsssdk',
        'kwsssfsssdk',
        'kwsssfsssdk',
        'kwffffffsdk',
        'kwsssfsssdk',
        'kwsssfsssdk',
        '.kssssssdk.',
        '.kssssssdk.',
        '..kssssdk..',
        '...kssdk...',
        '....kkk....',
      ],
      { k: 'ink', w: 'stone4', s: 'stone3', d: 'stone2', f: 'fire3' },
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
    'ui/up': new Canvas(7, 5).letters(['...k...', '..kGk..', '.kGGgk.', 'kGGgggk', 'kkkkkkk'], {
      k: 'ink',
      g: 'leaf3',
      G: 'leaf4',
    }),
    'ui/down': new Canvas(7, 5).letters(['kkkkkkk', 'kFFfffk', '.kFffk.', '..kfk..', '...k...'], {
      k: 'ink',
      f: 'fire2',
      F: 'fire3',
    }),
    'ui/foe-shadow': new Canvas(64, 9).ellipse(32, 4.5, 31, 4, 'ink'),
    'ui/shadow': new Canvas(14, 5).ellipse(7, 2.5, 6.5, 2.2, 'leaf0'),
  };
}
