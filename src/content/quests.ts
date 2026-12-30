import type { Note, Quest, QuestNote } from '../core/journal/journal';
import type { Condition } from '../core/state/conditions';
import { COAST, DESERT, NORTH, PEAK, SOUTH, SPIRE, VALE, WOOD } from './regions';

/** Flags that must be set, or with a leading `!`, must not be. */
const flags = (...names: readonly string[]): readonly Condition[] =>
  names.map((name) => ({ flag: name.replace('!', ''), isSet: !name.startsWith('!') }));

/** What to do from the moment that a flag is set. */
const from = (flag: string, text: string): Note => ({ when: flags(flag), text });

/** Where to go for what the notes say. */
const at = (region: string, ...notes: readonly Note[]): readonly QuestNote[] =>
  notes.map((note) => ({ ...note, region }));

/** What people ask of the hero, in the order of the story. */
export const QUESTS: readonly Quest[] = [
  {
    id: 'jubilee',
    name: 'A Sword for the King',
    from: 'Brannoc',
    notes: [
      ...at(
        VALE,
        from('has-blade', "Fetch the scabbard for the King's Blade. Brannoc left it at the mill, east of the bridge."),
        from('cellar-open', 'Something in the mill cellar scratches and hums. The scabbard must be down there.'),
        from('has-scabbard', "Take the King's Blade to the great hall of Aldercrest, south of Hearthmere."),
        from('king-cursed', 'You brought the king his sword. He gave it back, and then he saved your life.'),
      ),
    ],
    done: flags('king-cursed'),
  },
  {
    id: 'king-in-stone',
    name: 'The King in Stone',
    from: 'Queen Maren',
    notes: [
      ...at(
        VALE,
        from('king-cursed', 'King Aldric stands in stone, and his heart still beats. Something must be able to undo it.'),
      ),
      ...at(
        WOOD,
        from('sent-east', 'The dragon flew east. Cross the mended bridge and find Thornhollow.'),
        from('chapter-two', 'You have crossed into Thornwood, where the paths do not stay where they are.'),
        from('names-back', 'Whoever cursed the king also stole the names of Thornwood. He is looking for one that fits.'),
      ),
      ...at(
        COAST,
        from('sent-to-coast', 'The lighthouse of Saltwick went dark on the night of the dragon. Take the road east, to the sea.'),
        from('light-burns', 'The marks are letters of one name. Whoever cursed the king is trying to lose it, piece by piece.'),
      ),
      ...at(
        SOUTH,
        from('ship-yours', 'He sailed for Dunmarrow, far in the south. Now you have a ship as well.'),
        from('saw-dunmarrow', 'You have crossed the Grey Sound. In Dunmarrow he asked for the way to the mines.'),
        from('beat-ironmaw', 'He wanted to see whether people without names do as they are told. They did, for seven days.'),
      ),
      ...at(
        DESERT,
        from('read-wall', 'The wall below the mines speaks of a temple in the desert. That is where he has gone.'),
      ),
      ...at(
        COAST,
        from('tamsin-told', 'He is looking for a place where fire falls asleep, behind Frostgate. Captain Tarn in Saltwick knows the north.'),
        from('asked-north', 'The ice has closed the way to Frostgate. Wait with Captain Tarn, and listen.'),
      ),
      ...at(
        NORTH,
        from('ice-broken', "The dragon has broken the ice, from the wrong side. The king's heart is slowing down. Sail to Frostgate."),
        from('saw-frostgate', 'In Frostgate there is ice that never melts. Whatever lies in it waits. The king could use some of that.'),
      ),
      ...at(
        VALE,
        from('has-ever-ice', 'You have the ice. Take it to the great hall of Aldercrest, quickly.'),
      ),
      ...at(
        PEAK,
        from('king-steady', "The ice holds the curse back, for a while. The dragon was taken over the pass, behind Frostgate's snowfield."),
        from('asked-pass', 'What falls on the pass is not snow. It is ash. The mountain it comes from is called Ashen Peak.'),
        from('saw-camp', 'Behind the last camp a path goes up over the slopes, to the gate of the dragonkeepers.'),
        from('saw-gate', 'The gate has no handle and no lock. It has bells, and signs, and it listens.'),
        {
          when: flags('saw-gate', 'heard-of-bells'),
          text: 'Moor is brown, Fern is green, Salt is white, Amber is gold, Rose is red. The gate wants brown, green, gold.',
        },
        from('saw-halls', 'The halls of the keepers. Every door in them wants a tune, and the dragon sings above you.'),
        from('found-dragon', 'You stand below the crater. It has stopped singing. It has heard you.'),
        from('beat-cindermaw', 'Rowan has lowered the sword.'),
      ),
      ...at(
        SPIRE,
        from('dawnbrand-whole', 'It knows its tune again, but not its name, and it has to obey. It flew north, to the Spire.'),
        from('saw-moor', 'Behind the crater lies a moor, and in the middle of it stands the Spire. Somebody has swept the path.'),
        from('saw-spire', 'In the Spire, things have lost their words. Give them one, and they are something. Take it back, and it will do for something else.'),
        from('met-morrow', 'Captain Morrow stands at a table for twenty-four. He does whatever the last of you has just done.'),
        from('beat-morrow', 'Captain Morrow has laid down his sword. Above the long table are the store, the study, and one more door.'),
        from('saw-last-door', 'This is the last door. Behind it, somebody pushes back a chair.'),
        from('last-door-open', 'The way to the roof is open. He is waiting up there, and he has a question.'),
        from('saw-an-ending', 'What would a dragon be, without its name? You have seen what comes of that. The shrine before the last door still stands.'),
      ),
    ],
    done: flags('saw-an-ending'),
  },
  {
    id: 'broken-sword',
    name: 'The Broken Sword',
    from: 'Queen Maren',
    notes: [
      ...at(
        VALE,
        from('king-cursed', 'Ask Ilse in the castle library what the broken sword is.'),
        from('knows-dawnbrand', 'The heart of Dawnbrand lies with Sir Halvard, in the Undercroft below the great hall.'),
        from('has-heart', 'Take the heart of the blade to Orla at the royal forge.'),
        from('dawnbrand-mended', 'Dawnbrand is mended. Show it to Queen Maren.'),
        from('sent-east', 'It was Dawnbrand, the only blade that ever wounded a dragon. Now it is mended.'),
      ),
    ],
    done: flags('sent-east'),
  },
  {
    id: 'goose',
    name: 'A Very Large Goose',
    from: 'Corin',
    notes: [
      ...at(
        VALE,
        from('goose-heard', 'A goose by the lake has robbed Corin of his whistle and his lunch.'),
        from('goose-met', 'The goose will not move for nothing. Something in Hearthmere smells of fresh bread.'),
        from('has-loaf', 'You have a warm loaf. The goose by the lake might like it more than Corin.'),
        from('goose-fed', 'The goose has left its nest. Look into it, and tell Corin.'),
        from('goose-done', 'All it ever wanted was the whole loaf.'),
      ),
    ],
    done: flags('goose-done'),
  },
  {
    id: 'hinges',
    name: 'Hinges for Tilda',
    from: 'Tilda',
    notes: [
      ...at(
        VALE,
        from('hinges-asked', 'The door of the mill squeaks. Two pieces of iron scrap and an anvil would help.'),
        from('hinges-made', 'The hinges are ready. Take them to Tilda.'),
        from('hinges-hung', 'The door of the mill is as quiet as the cellar.'),
      ),
    ],
    done: flags('hinges-hung'),
  },
  {
    id: 'flowers',
    name: 'Flowers for Nobody',
    from: 'Elder Maud',
    notes: [
      ...at(
        VALE,
        from('flowers-asked', 'Dawnbells grow in the northern hills of the Vale. Maud wants some for a grave.'),
        from('has-dawnbells', 'Lay the dawnbells on the stone without a name, in the Old Barrow.'),
        from('flowers-laid', 'The flowers are on the grave. Maud should know.'),
        from('maud-thanked', 'It was the grave of her sister. Maud has kept her bell for fifty years.'),
      ),
    ],
    done: flags('maud-thanked'),
  },
  {
    id: 'forest',
    name: 'The Forest That Forgets',
    from: 'Wren',
    notes: [
      ...at(
        WOOD,
        from('walked-in-circle', 'The road through Thornwood leads back to its own beginning. It takes two to walk it.'),
        from('wren-joined', 'Go east with Wren, to the village of Thornhollow.'),
        from('saw-thornhollow', 'Thornhollow is losing its words. Ask Sorrel, in the house with the herbs, in the south-west.'),
        from('heard-of-oak', 'Someone has been to see Mother Bramble. The Hollow Oak is north, where the paths move about.'),
        from('names-back', 'Mother Bramble has her names back. Go home with Wren, and listen.'),
        from('sorrel-knows', 'Sorrel knows whose boots those are.'),
      ),
    ],
    done: flags('sorrel-knows'),
  },
  {
    id: 'inn-word',
    name: 'Three Letters',
    from: 'Tobin',
    notes: [
      ...at(
        WOOD,
        from('inn-asked', 'The board with the word on it has walked off. Lost things must go somewhere.'),
        from('has-inn-board', 'You have found a board with three letters on it. Take it to Tobin, in the place with the beds.'),
        from('inn-named', 'It is an inn. It was an inn the whole time.'),
      ),
    ],
    done: flags('inn-named'),
  },
  {
    id: 'lily',
    name: 'Somebody by the Well',
    from: 'Bram',
    notes: [
      ...at(
        WOOD,
        from('lily-asked', 'Bram wants a wood lily for the person by the well. They grow by the pond, west of the village.'),
        { when: flags('lily-asked', 'has-wood-lily'), text: 'You have a wood lily. Take it to the person by the well.' },
        from('has-ring', 'There is a ring now, too. Bram, at the fence, might know whose it is.'),
        from('lily-done', 'B and L. It says so on the inside.'),
      ),
    ],
    done: flags('lily-done'),
  },
  {
    id: 'lighthouse',
    name: 'The Dark Lighthouse',
    from: 'Jory',
    notes: [
      ...at(
        COAST,
        from('saw-the-sea', 'The lighthouse has been dark for nine days. Go east along the coast, to Saltwick.'),
        from('saw-saltwick', 'No ship leaves Saltwick. Ask for Osric, in the house with the lantern over the door.'),
        from('osric-joined', 'Go up to the lighthouse with Osric. The path begins at the end of the main street.'),
        from('has-lamp-key', 'You have the key. A chain works the shutters: wax gives way to light, sea roses to the dark.'),
        from('heard-keeper', 'Somebody at the top wants the shutters closed. Light melts the wax, the dark shuts the sea roses.'),
        from('light-burns', 'The light burns again. Captain Tarn, at the far pier, should hear what it was.'),
        from('ship-yours', 'The Homeward has her name back, and people to sail her.'),
      ),
    ],
    done: flags('ship-yours'),
  },
  {
    id: 'sunsteel',
    name: 'Not Yet Whole',
    from: 'Thora',
    notes: [
      ...at(
        DESERT,
        from('heard-of-sunsteel', 'Dawnbrand is mended, but not finished. It wants sunsteel, from the desert behind Dunmarrow.'),
        from('read-wall', 'Under the temple of the sun lies iron that remembers it. The temple is in the desert, in the south.'),
        from('noon-struck', 'Dawnbrand keeps the light of noon now. What it still lacks is not steel.'),
      ),
    ],
    done: flags('noon-struck'),
  },
  {
    id: 'twenty-three',
    name: 'Twenty-Three',
    from: 'Osric',
    notes: [
      ...at(
        SOUTH,
        from('chapter-four', 'In Dunmarrow people have numbers instead of names. Ask in the counting house who thought of that.'),
        from('met-halla', 'Twenty-three miners are under the ground. Only number 212, at the glassworks, still goes down there.'),
        from('tamsin-joined', 'Tamsin has the key to the mines. The way down is outside the east gate, below the great wheel.'),
        from('saw-carts', 'Carts cross the chasms. A lever sets the points, and the points decide where a cart goes.'),
        from('found-gallery-fourteen', 'You are below Gallery 14. Something large is digging down there, and does not stop.'),
        from('beat-ironmaw', 'The miners are free. Their lift goes up to the pit head from the last gallery.'),
        from('lift-runs', 'The miners are going home. Go into the city with them, by the east gate.'),
        from('miners-home', 'All twenty-three are home, and each of them has been called by name.'),
      ),
    ],
    done: flags('miners-home'),
  },
  {
    id: 'sea-of-glass',
    name: 'The Sea of Glass',
    from: 'Tamsin',
    notes: [
      ...at(
        DESERT,
        from('sand-open', 'The temple lies far in the south, under the sand. Caravans rest at the Nine Palms, in the east.'),
        from('heard-of-wind', 'The name of the wind is cut into three stones: one in the north-west, one in the west, one in the south-east.'),
        { when: flags('heard-of-wind', 'stone-one', 'stone-two', 'stone-three'), text: 'You have all three pieces of the name. Say it to the wind, in the south.' },
        from('wind-called', 'Selima has lain down. The way south is open.'),
        from('saw-glass', 'A road of new glass leads through the old. At the end of it stands the gate of Qasr.'),
        from('first-hours', 'In Qasr doors open where the light falls. The mirrors can be turned.'),
        from('found-asking-place', 'Two floors down, somebody very large is breathing.'),
        from('beat-sphinx', 'The Sphinx is asleep. Behind her lies the forge of the temple.'),
        from('tamsin-told', "Tamsin was Vezarin's pupil. She will tell you the rest in Frostgate."),
      ),
    ],
    done: flags('tamsin-told'),
  },
  {
    id: 'only-for-a-while',
    name: 'Only for a While',
    from: 'Dagny',
    notes: [
      ...at(
        NORTH,
        from('saw-frostgate', 'A house in Frostgate has a lantern beside its door, even in the daytime. Osric knows what that means.'),
        from('heard-of-isvarra', 'Whoever falls ill in Frostgate goes up to Isvarra, into the ice. Nobody has ever come down.'),
        from('on-the-list', 'You are on the list, and the gate opens for the list. But Tamsin still has a key in her pocket.'),
        from('tamsins-room', "It was Tamsin's idea to take a name apart. She was fourteen. Hjalmar can open the gate now."),
        from('gate-north-open', 'The cairns in the snowfield lead north, to the glacier.'),
        from('saw-ice', 'On bare ice you slide until something stops you. Braziers melt the doors.'),
        from('found-isvarra', 'Isvarra has made up four beds. When she says hush, get behind something.'),
        from('beat-isvarra', 'There has been a cure for twenty years, and nobody had told her. Ask her for some of the ice.'),
        from('has-ever-ice', 'Isvarra is waking them, one after the other. She started with Signe.'),
      ),
    ],
    done: flags('has-ever-ice'),
  },
  {
    id: 'hide-and-seek',
    name: 'Ready or Not',
    from: 'Juno',
    notes: [
      ...at(
        SOUTH,
        from('seek-asked', 'Juno has been counting for three days. Bo, Mab and a dog called Biscuit are still hidden.'),
        { when: flags('seek-asked', 'found-bo'), text: 'You have found Bo. Mab and the dog are still hidden.' },
        { when: flags('seek-asked', 'found-mab'), text: 'You have found Mab. Bo and the dog are still hidden.' },
        { when: flags('seek-asked', 'found-dog'), text: 'You have found the dog. Bo and Mab are still hidden.' },
        { when: flags('seek-asked', 'found-bo', 'found-mab'), text: 'Only the dog is still hidden. He likes places that smell of dinner.' },
        { when: flags('seek-asked', 'found-bo', 'found-dog'), text: 'Only Mab is still hidden. She is small enough to fit under nearly everything.' },
        { when: flags('seek-asked', 'found-mab', 'found-dog'), text: 'Only Bo is still hidden. His place is the best in the city, he says.' },
        { when: flags('seek-asked', 'found-bo', 'found-mab', 'found-dog'), text: 'You have found all three. Tell Juno that she can stop counting.' },
        from('seek-done', 'Now it is your turn to hide. Juno will count to nine thousand.'),
      ),
    ],
    done: flags('seek-done'),
  },
  {
    id: 'duchess',
    name: 'The Twenty-Fourth',
    from: 'Grandfather Tull',
    notes: [
      ...at(
        SOUTH,
        from('duchess-asked', "Tull's canary is still in the mine. She has no number, so nobody has missed her. She likes seed."),
        from('found-duchess', 'The Duchess has been found, and sits on Wren. Take her home to Grandfather Tull.'),
        from('duchess-home', 'Twenty-four came home. Tull has always said so.'),
      ),
    ],
    done: flags('duchess-home'),
  },
  {
    id: 'camel',
    name: 'What He Comes To',
    from: 'Lulu',
    notes: [
      ...at(
        DESERT,
        from('camel-asked', 'A camel has run away, to the south-west. He only comes to his real name, and it is not a dignified one.'),
        from('camel-found', 'The camel has gone home by himself. Lulu will want to hear about it.'),
        from('camel-thanked', 'He lies at the Nine Palms and looks offended. Lulu says that he is happy.'),
      ),
    ],
    done: flags('camel-thanked'),
  },
  {
    id: 'enough',
    name: 'Forty Years in Spring',
    from: 'Baraka',
    notes: [
      ...at(
        DESERT,
        from('met-baraka', 'Baraka is digging a well for his wife, in the west. It needs a name. Nour is at the Nine Palms.'),
        from('well-word', 'Nour has a word for the well. Take it to Baraka.'),
        from('well-named', 'It is called Enough. There had been water in it for some time.'),
      ),
    ],
    done: flags('well-named'),
  },
  {
    id: 'cough',
    name: 'A Cough',
    from: 'Inge',
    notes: [
      ...at(
        NORTH,
        from('cough-asked', 'Ulf has a cough, and goes up tomorrow. His house stands south-east of the square.'),
        from('cough-heard', 'Honey, a bitterroot and a week in bed. Olaf keeps bees, in the east of the snowfield.'),
        from('has-snow-honey', 'You have the honey. It also takes one bitterroot, and Osric. Go back to Ulf.'),
        from('ulf-well', 'Ulf is the first person in forty years to be made well in Frostgate. Inge has written it down.'),
      ),
    ],
    done: flags('ulf-well'),
  },
  {
    id: 'mittens',
    name: 'A Dropped Stitch',
    from: 'Torvald',
    notes: [
      ...at(
        NORTH,
        from('mittens-asked', "Torvald's wife Liv sleeps in the glacier. Take her the mittens. She would know them by the thumb."),
        from('gave-mittens', 'The mittens hang on her board, on the second floor. Somebody will have to wake her.'),
        { when: flags('mittens-asked', 'king-steady'), text: 'They are coming down from the glacier now. Look for Torvald in Frostgate.' },
        from('mittens-done', 'Eleven pairs. She is keeping ten.'),
      ),
    ],
    done: flags('mittens-done'),
  },
  {
    id: 'eleven-colours',
    name: 'Eleven Colours',
    from: 'Ottilie',
    notes: [
      ...at(
        PEAK,
        from('colours-asked', 'The ash has turned all of Ottilie\'s colours grey. A rose grows on the slopes, where the fire has gone cold.'),
        from('has-cinder-rose', 'You have the rose. Take it to Ottilie, at the last camp.'),
        from('colours-done', 'Number twenty is red. It was the whole time.'),
      ),
    ],
    done: flags('colours-done'),
  },
  {
    id: 'black-to-move',
    name: 'The Name on the Stone',
    from: 'Sefa',
    notes: [
      ...at(
        VALE,
        from('stone-asked', 'Sefa has written one line to her sister. Elder Maud lives in Hearthmere, near the green.'),
      ),
      ...at(
        PEAK,
        from('maud-left', 'Maud is on her way to the valley, with the small chisel. She wanted to stop somewhere first.'),
        from('name-done', 'Fifty years late, and both of them are talking at once.'),
      ),
    ],
    done: flags('name-done'),
  },
  {
    id: 'three-names',
    name: 'Three Empty Lines',
    from: 'Posy',
    notes: [
      ...at(
        COAST,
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
      ),
    ],
    done: flags('names-done'),
  },
  {
    id: 'admiral',
    name: 'The Missing Admiral',
    from: 'Barnaby',
    notes: [
      ...at(
        COAST,
        from('has-herring', "Barnaby's cat sailed with the herring boats, and has not come back. They always put in at Gull Skerry."),
        from('cat-home', 'The Admiral has gone home on your ship. Barnaby will have noticed.'),
        from('cat-paid', 'The Admiral has the best bed. You may have one of the others.'),
      ),
    ],
    done: flags('cat-paid'),
  },
  {
    id: 'bottle',
    name: 'Number Seven',
    from: 'Nat',
    notes: [
      ...at(
        COAST,
        from('bottle-asked', 'Nat throws a letter to his father into the harbour every day. Dov is on the Petrel, in Dunmarrow.'),
      ),
      ...at(
        SOUTH,
        from('has-bottle', 'Number seven got as far as Bell Rock. Take it to Dov, in Dunmarrow.'),
      ),
      ...at(
        COAST,
        from('has-reply', 'Dov has written an answer. Take it to Nat, in Saltwick.'),
        from('bottle-done', 'Four more tides. Nat is cutting them into a stick.'),
      ),
    ],
    done: flags('bottle-done'),
  },
  {
    id: 'waiter',
    name: 'The Dumb Waiter',
    from: 'Tamsin',
    notes: [
      ...at(
        SPIRE,
        from('soup-asked', 'On the third floor of the Spire there is a dumb waiter. It would bring anything, if somebody told it what.'),
        { when: flags('soup-asked', 'knows-soup'), text: 'There was a word in one of the jars: SOUP. A hatch on the third floor is waiting for that.' },
        from('soup-done', 'It is leek, and the bread is in it.'),
      ),
    ],
    done: flags('soup-done'),
  },
  {
    id: 'stone-name',
    name: 'A Name in Stone',
    from: 'Petra',
    notes: [
      ...at(
        VALE,
        from('stone-name-asked', 'The First Smith on the pedestal in Aldercrest has lost his name. Petra could carve it again, if she knew it.'),
        { when: flags('stone-name-asked', 'forge-lit'), text: 'You know the name now. Petra is sitting next to the statue in Aldercrest.' },
        from('stone-name-done', 'Three letters, and no beard.'),
      ),
    ],
    done: flags('stone-name-done'),
  },
];
