import type { Ending } from '../core/journal/journal';

/** How the story can end. The first one needs nothing but courage. */
export const ENDINGS: readonly Ending[] = [
  {
    id: 'tune',
    name: 'The Right Tune',
    about: 'The king woke up. The dragon never heard its name.',
    clue: 'Somebody knew the tune, but not the word.',
    seen: 'seen-tune',
    now: 'now-tune',
  },
  {
    id: 'name',
    name: 'The Right Word',
    about: 'You called the dragon by its name, and it came.',
    clue: 'The dragon has a tune now, but still no name. Seven letters of it are out there.',
    seen: 'seen-name',
    now: 'now-name',
    picture: 'title-free',
  },
];
