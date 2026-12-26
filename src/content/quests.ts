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
      from('sent-to-coast', 'The lighthouse of Saltwick went dark on the night of the dragon. Take the road east, to the sea.'),
      from('light-burns', 'The marks are letters of one name. Whoever cursed the king is trying to lose it, piece by piece.'),
      from('ship-yours', 'He sailed for Dunmarrow, far in the south. Now you have a ship as well.'),
      from('saw-dunmarrow', 'You have crossed the Grey Sound. In Dunmarrow he asked for the way to the mines.'),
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
  {
    id: 'lighthouse',
    name: 'The Dark Lighthouse',
    from: 'Jory',
    notes: [
      from('saw-the-sea', 'The lighthouse has been dark for nine days. Go east along the coast, to Saltwick.'),
      from('saw-saltwick', 'No ship leaves Saltwick. Ask for Osric, in the house with the lantern over the door.'),
      from('osric-joined', 'Go up to the lighthouse with Osric. The path begins at the end of the main street.'),
      from('has-lamp-key', 'You have the key. A chain works the shutters: wax gives way to light, sea roses to the dark.'),
      from('heard-keeper', 'Somebody at the top wants the shutters closed. Light melts the wax, the dark shuts the sea roses.'),
      from('light-burns', 'The light burns again. Captain Tarn, at the far pier, should hear what it was.'),
      from('ship-yours', 'The Homeward has her name back, and people to sail her.'),
    ],
    done: flags('ship-yours'),
  },
  {
    id: 'sunsteel',
    name: 'Not Yet Whole',
    from: 'Thora',
    notes: [
      from('heard-of-sunsteel', 'Dawnbrand is mended, but not finished. It wants sunsteel, from the desert behind Dunmarrow.'),
    ],
    // It ends with the sunsteel, in chapter 4.
    done: null,
  },
  {
    id: 'three-names',
    name: 'Three Empty Lines',
    from: 'Posy',
    notes: [
      from('names-asked', 'Three of the drowned have no names: one without boots, one who carved, one who owed for a supper.'),
      // What is still missing always stands there, whichever name was found first.
      { when: flags('names-asked', 'boots-name'), text: 'The boots were Tam Hallet\'s. Two are left: one who carved, one who owed for a supper.' },
      { when: flags('names-asked', 'oar-name'), text: 'Will Anstey carved. Two are left: one without boots, one who owed for a supper.' },
      { when: flags('names-asked', 'slate-name'), text: 'Ned Pask owed for the supper. Two are left: one without boots, one who carved.' },
      { when: flags('names-asked', 'boots-name', 'oar-name'), text: 'Tam Hallet, Will Anstey. One is left: the one who owed for a supper.' },
      { when: flags('names-asked', 'boots-name', 'slate-name'), text: 'Tam Hallet, Ned Pask. One is left: the one who carved.' },
      { when: flags('names-asked', 'oar-name', 'slate-name'), text: 'Will Anstey, Ned Pask. One is left: the one without boots.' },
      { when: flags('names-asked', 'boots-name', 'oar-name', 'slate-name'), text: 'You know all three names. Posy has the good pen.' },
      from('names-done', 'Tam Hallet. Will Anstey. Ned Pask.'),
    ],
    done: flags('names-done'),
  },
  {
    id: 'admiral',
    name: 'The Missing Admiral',
    from: 'Barnaby',
    notes: [
      from('has-herring', "Barnaby's cat sailed with the herring boats, and has not come back. They always put in at Gull Skerry."),
      from('cat-home', 'The Admiral has gone home on your ship. Barnaby will have noticed.'),
      from('cat-paid', 'The Admiral has the best bed. You may have one of the others.'),
    ],
    done: flags('cat-paid'),
  },
  {
    id: 'bottle',
    name: 'Number Seven',
    from: 'Nat',
    notes: [
      from('bottle-asked', 'Nat throws a letter to his father into the harbour every day. Dov is on the Petrel, in Dunmarrow.'),
      from('has-bottle', 'Number seven got as far as Bell Rock. Take it to Dov, in Dunmarrow.'),
      from('has-reply', 'Dov has written an answer. Take it to Nat, in Saltwick.'),
      from('bottle-done', 'Four more tides. Nat is cutting them into a stick.'),
    ],
    done: flags('bottle-done'),
  },
];
