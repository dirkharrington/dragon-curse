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
      from('names-back', 'Whoever cursed the king also stole the names of Thornwood. He is looking for one that fits.'),
      from('sent-to-coast', 'In the same night the lighthouse of Saltwick went dark. Take the road east, to the sea.'),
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
      from('sent-east', 'It was Dawnbrand, the only blade that ever wounded a dragon. Now it is mended.'),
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
  {
    id: 'forest',
    name: 'The Forest That Forgets',
    from: 'Wren',
    notes: [
      from('walked-in-circle', 'The road through Thornwood leads back to its own beginning. It takes two to walk it.'),
      from('wren-joined', 'Go east with Wren, to the village of Thornhollow.'),
      from('saw-thornhollow', 'Thornhollow is losing its words. Ask Sorrel, in the house with the herbs, in the south-west.'),
      from('heard-of-oak', 'Someone has been to see Mother Bramble. The Hollow Oak is north, where the paths move about.'),
      from('names-back', 'Mother Bramble has her names back. Go home with Wren, and listen.'),
      from('sorrel-knows', 'Sorrel knows whose boots those are.'),
    ],
    done: flags('sorrel-knows'),
  },
  {
    id: 'inn-word',
    name: 'Three Letters',
    from: 'Tobin',
    notes: [
      from('inn-asked', 'The board with the word on it has walked off. Lost things must go somewhere.'),
      from('has-inn-board', 'You have found a board with three letters on it. Take it to Tobin, in the place with the beds.'),
      from('inn-named', 'It is an inn. It was an inn the whole time.'),
    ],
    done: flags('inn-named'),
  },
  {
    id: 'lily',
    name: 'Somebody by the Well',
    from: 'Bram',
    notes: [
      from('lily-asked', 'Bram wants a wood lily for the person by the well. They grow by the pond, west of the village.'),
      { when: flags('lily-asked', 'has-wood-lily'), text: 'You have a wood lily. Take it to the person by the well.' },
      from('has-ring', 'There is a ring now, too. Bram, at the fence, might know whose it is.'),
      from('lily-done', 'B and L. It says so on the inside.'),
    ],
    done: flags('lily-done'),
  },
];
