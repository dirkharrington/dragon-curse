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
    // On a map, small enough for two doors next to each other.
    'ui/map-you': new Canvas(9, 9).letters(
      ['..kkkkk..', '.kwwwwwk.', 'kwrrrrrwk', 'kwrrrrrwk', 'kwrrrrrwk', '.kwrrrwk.', '..kwrwk..', '...kwk...', '....k....'],
      { k: 'ink', w: 'stone4', r: 'fire1' },
    ),
    'ui/map-way': new Canvas(7, 7).letters(
      ['..kkk..', '.kFFFk.', 'kFdddFk', 'kFdddFk', 'kFdddFk', 'kFdddFk', 'kkkkkkk'],
      { k: 'ink', F: 'stone4', d: 'bark1' },
    ),
    'ui/map-shrine': new Canvas(9, 9).letters(
      ['....k....', '...kbk...', '..kbWbk..', '.kbWWWbk.', 'kbWWWWWbk', '.kbWWWbk.', '..kbWbk..', '...kbk...', '....k....'],
      { k: 'ink', b: 'sky2', W: 'sky3' },
    ),
    'ui/map-inn': new Canvas(9, 9).letters(
      ['..kkkk...', '.kFFFkk..', 'kFFFk....', 'kFFk.....', 'kFFk...k.', 'kFFFkkkFk', '.kFFFFFk.', '..kFFFk..', '...kkk...'],
      { k: 'ink', F: 'fire4' },
    ),
    'ui/map-anvil': new Canvas(9, 8).letters(
      ['kkkkkkkkk', 'kwwwwwwwk', 'kkwssssk.', '.kkssk...', '..kssk...', '.kssssk..', 'kwssssdk.', 'kkkkkkkk.'],
      { k: 'ink', w: 'stone4', s: 'stone3', d: 'stone2' },
    ),
    'ui/map-shop': new Canvas(9, 9).letters(
      ['..kkkkk..', '.kgGGGgk.', 'kgGgggggk', 'kGggGgggk', 'kGgGGGggk', 'kGggGgggk', 'kgggggggk', '.kgggggk.', '..kkkkk..'],
      { k: 'ink', g: 'leaf3', G: 'leaf4' },
    ),
    'ui/map-frame': new Canvas(15, 15).box(0, 0, 15, 15, 'fire4', 'ink').rect(2, 2, 11, 11, 'ink').rect(3, 3, 9, 9, null),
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
