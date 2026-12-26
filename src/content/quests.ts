import type { Note, Quest } from '../core/journal/journal';
import type { Condition } from '../core/state/conditions';

/** Flags that must be set, or with a leading `!`, must not be. */
const flags = (...names: readonly string[]): readonly Condition[] =>
  names.map((name) => ({ flag: name.replace('!', ''), isSet: !name.startsWith('!') }));

/** What to do from the moment that a flag is set. */
const from = (flag: string, text: string): Note => ({ when: flags(flag), text });

/** What people ask of the hero, in the order of the story. */
export const QUESTS: readonly Quest[] = [
  {
    id: 'jubilee',
    name: 'A Sword for the King',
    from: 'Brannoc',
    notes: [
      from('has-blade', "Fetch the scabbard for the King's Blade. Brannoc left it at the mill, east of the bridge."),
      from('cellar-open', 'Something in the mill cellar scratches and hums. The scabbard must be down there.'),
      from('has-scabbard', "Take the King's Blade to the great hall of Aldercrest, south of Hearthmere."),
      from('king-cursed', 'You brought the king his sword. He gave it back, and then he saved your life.'),
    ],
    done: flags('king-cursed'),
  },
  {
    id: 'king-in-stone',
    name: 'The King in Stone',
    from: 'Queen Maren',
    notes: [
      from('king-cursed', 'King Aldric stands in stone, and his heart still beats. Something must be able to undo it.'),
      from('sent-east', 'The dragon flew east. Cross the mended bridge and find Thornhollow.'),
      from('chapter-two', 'You have crossed into Thornwood, where the paths do not stay where they are.'),
    ],
    // It ends with the last chapter.
    done: null,
  },
  {
    id: 'broken-sword',
    name: 'The Broken Sword',
    from: 'Queen Maren',
    notes: [
      from('king-cursed', 'Ask Ilse in the castle library what the broken sword is.'),
      from('knows-dawnbrand', 'The heart of Dawnbrand lies with Sir Halvard, in the Undercroft below the great hall.'),
      from('has-heart', 'Take the heart of the blade to Orla at the royal forge.'),
      from('dawnbrand-mended', 'Dawnbrand is mended. Show it to Queen Maren.'),
      from('sent-east', 'It was Dawnbrand, the only blade that ever wounded a dragon. Now it is whole again.'),
    ],
    done: flags('sent-east'),
  },
  {
    id: 'goose',
    name: 'A Very Large Goose',
    from: 'Corin',
    notes: [
      from('goose-heard', 'A goose by the lake has robbed Corin of his whistle and his lunch.'),
      from('goose-met', 'The goose will not move for nothing. Something in Hearthmere smells of fresh bread.'),
      from('has-loaf', 'You have a warm loaf. The goose by the lake might like it more than Corin.'),
      from('goose-fed', 'The goose has left its nest. Look into it, and tell Corin.'),
      from('goose-done', 'All it ever wanted was the whole loaf.'),
    ],
    done: flags('goose-done'),
  },
  {
    id: 'hinges',
    name: 'Hinges for Tilda',
    from: 'Tilda',
    notes: [
      from('hinges-asked', 'The door of the mill squeaks. Two pieces of iron scrap and an anvil would help.'),
      from('hinges-made', 'The hinges are ready. Take them to Tilda.'),
      from('hinges-hung', 'The door of the mill is as quiet as the cellar.'),
    ],
    done: flags('hinges-hung'),
  },
  {
    id: 'flowers',
    name: 'Flowers for Nobody',
    from: 'Elder Maud',
    notes: [
      from('flowers-asked', 'Dawnbells grow in the northern hills of the Vale. Maud wants some for a grave.'),
      from('has-dawnbells', 'Lay the dawnbells on the stone without a name, in the Old Barrow.'),
      from('flowers-laid', 'The flowers are on the grave. Maud should know.'),
      from('maud-thanked', 'It was the grave of her sister. Maud has kept her bell for fifty years.'),
    ],
    done: flags('maud-thanked'),
  },
];
