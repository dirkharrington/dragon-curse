# battle/battle

## Interfaces

### Battle

A battle between two rounds, waiting for orders.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-asked"></a> `asked` | `readonly` | readonly `number`[] | The riddles that were asked since the last time all of them had been. |
| <a id="property-conditions"></a> `conditions` | `readonly` | readonly `Readonly`\<`Partial`\<`Record`\< \| `"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"` \| `"frozen"` \| `"weakened"` \| `"exposed"` \| `"bared"` \| `"carried"` \| `"unnamed"` \| `"shielded"` \| `"roused"`, `number`\>\>\>[] | What each hero suffers from, in the order of the party. |
| <a id="property-escapes"></a> `escapes` | `readonly` | `number` | - |
| <a id="property-foes"></a> `foes` | `readonly` | readonly [`Foe`](#foe)[] | - |
| <a id="property-formation"></a> `formation` | `readonly` | [`Formation`](#formation) | - |
| <a id="property-kept"></a> `kept?` | `readonly` | [`Kept`](#kept) | Set during a lesson, or a fight that costs nothing. |
| <a id="property-riddle"></a> `riddle` | `readonly` | [`OpenRiddle`](#openriddle) \| `null` | While somebody waits for an answer, nobody takes orders. |
| <a id="property-round"></a> `round` | `readonly` | `number` | The round that comes next, from 1. Everybody who comes later begins with the first. |
| <a id="property-used"></a> `used` | `readonly` | readonly [`Used`](#used)[] | What the gear of each hero has done, in the order of the party. |
| <a id="property-wave"></a> `wave` | `readonly` | `number` | How many groups of foes have been beaten already. |
| <a id="property-words"></a> `words` | `readonly` | [`Words`](#words) | - |

***

### Enemy

One kind of enemy.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about"></a> `about` | `readonly` | `string` | - |
| <a id="property-agility"></a> `agility` | `readonly` | `number` | - |
| <a id="property-attack"></a> `attack` | `readonly` | `number` | - |
| <a id="property-defence"></a> `defence` | `readonly` | `number` | - |
| <a id="property-drawnas"></a> `drawnAs?` | `readonly` | `string` | The enemy whose pictures it has, if there are none of its own. |
| <a id="property-drop"></a> `drop` | `readonly` | \| \{ `chance`: `number`; `itemId`: `string`; \} \| `null` | - |
| <a id="property-elements"></a> `elements` | `readonly` | [`Resistance`](#resistance) | How much of each element gets through, if it is not the usual amount. |
| <a id="property-gold"></a> `gold` | `readonly` | `number` | - |
| <a id="property-heats"></a> `heats?` | `readonly` | [`Heats`](#heats) | - |
| <a id="property-hp"></a> `hp` | `readonly` | `number` | - |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-immune"></a> `immune` | `readonly` | readonly ( \| `"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"` \| `"frozen"` \| `"weakened"` \| `"exposed"` \| `"bared"` \| `"carried"` \| `"unnamed"` \| `"shielded"` \| `"roused"`)[] | - |
| <a id="property-isboss"></a> `isBoss` | `readonly` | `boolean` | - |
| <a id="property-islisted"></a> `isListed` | `readonly` | `boolean` | Whether the journal has a line for it. |
| <a id="property-lesson"></a> `lesson?` | `readonly` | [`Lesson`](#lesson) | If set, a battle against it is a lesson. |
| <a id="property-mirrors"></a> `mirrors?` | `readonly` | `"last"` \| `"strongest"` | Whether it waits for everybody else, and then does what one of the heroes did: the last in the row, however quick that one is, or whoever did the most harm in this round. |
| <a id="property-moves"></a> `moves` | `readonly` | readonly [`Move`](#move)[] | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-phases"></a> `phases?` | `readonly` | [`Phases`](#phases) | - |
| <a id="property-plates"></a> `plates?` | `readonly` | [`Plates`](#plates) | - |
| <a id="property-regrowth"></a> `regrowth?` | `readonly` | `number` | The share of all health that grows back every round, unless fire has touched it. |
| <a id="property-riddles"></a> `riddles?` | `readonly` | [`Riddler`](#riddler) | - |
| <a id="property-rises"></a> `rises?` | `readonly` | [`Riser`](#riser) | - |
| <a id="property-scales"></a> `scales?` | `readonly` | `number` | The share of all harm that its scales let through until a blade has opened them. |
| <a id="property-shares"></a> `shares?` | `readonly` | `number` | How much of all health that the heroes give each other it gets as well. |
| <a id="property-thief"></a> `thief?` | `readonly` | [`Thief`](#thief) | - |
| <a id="property-wisdom"></a> `wisdom` | `readonly` | `number` | - |
| <a id="property-xp"></a> `xp` | `readonly` | `number` | - |
| <a id="property-yields"></a> `yields?` | `readonly` | `string` | What is told of somebody who gives in where others fall. |

***

### Foe

An enemy in a battle.

#### Extends

- [`Stance`](#stance)

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-conditions-1"></a> `conditions` | `readonly` | [`Conditions`](#conditions) | - | - |
| <a id="property-cover"></a> `cover` | `readonly` | `number` | How many more blows its shield can take, or 0 without one. | - |
| <a id="property-enemyid-1"></a> `enemyId` | `readonly` | `string` | - | - |
| <a id="property-hasrisen"></a> `hasRisen` | `readonly` | `boolean` | Whether it has got up again already. | - |
| <a id="property-heat"></a> `heat` | `readonly` | `number` | For how many rounds it has been getting hotter. | - |
| <a id="property-hp-1"></a> `hp` | `readonly` | `number` | - | - |
| <a id="property-left"></a> `left` | `readonly` | `number` | How many rounds it still lasts. | [`Stance`](#stance).[`left`](#property-left-1) |
| <a id="property-lift"></a> `lift` | `readonly` | `number` | How many more blows bring them down from the air, or 0 on the ground. | [`Stance`](#stance).[`lift`](#property-lift-1) |
| <a id="property-loan"></a> `loan` | `readonly` | [`Loan`](#loan) \| `null` | What it has borrowed. | - |
| <a id="property-name-1"></a> `name` | `readonly` | `string` | The name with a letter when there are several of a kind. | - |
| <a id="property-phase"></a> `phase` | `readonly` | `number` | Which of the ways it is, or -1 if there is only one. | [`Stance`](#stance).[`phase`](#property-phase-1) |
| <a id="property-plates-1"></a> `plates` | `readonly` | `number` | How many plates of its armour are left. | - |
| <a id="property-prepared"></a> `prepared` | `readonly` | `string` \| `null` | The skill it has prepared, if it gave a warning. | - |
| <a id="property-wear"></a> `wear` | `readonly` | `number` | How many more blows the next of them can take. | - |

***

### Formation

Who fights, and where.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-background"></a> `background` | `readonly` | `string` | - |
| <a id="property-canflee"></a> `canFlee` | `readonly` | `boolean` | - |
| <a id="property-foes-1"></a> `foes` | `readonly` | readonly `string`[] | - |
| <a id="property-helper"></a> `helper?` | `readonly` | [`Helper`](#helper) | - |
| <a id="property-more"></a> `more?` | `readonly` | readonly (readonly `string`[])[] | Who comes next, each group as soon as the one before is beaten. |
| <a id="property-music"></a> `music?` | `readonly` | `string` | The song it is fought to, if that is not the usual one. |
| <a id="property-rounds"></a> `rounds?` | `readonly` | `number` | A scene of the story ends after so many rounds, and nobody can fall before that. |
| <a id="property-share"></a> `share?` | `readonly` | [`Share`](#share) | How much of themselves all foes bring along, if that is not all of it. |
| <a id="property-trial"></a> `trial?` | `readonly` | [`Trial`](#trial) | If set, the fight costs nothing: everybody begins it rested, and afterwards everything is as it was before, except for what was learned. |

***

### Heats

An enemy whose blows grow with every round, until frost cools it down.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-by"></a> `by` | `readonly` | `number` | How much harder it hits for every round, as a share of its usual strength. |
| <a id="property-cools"></a> `cools` | `readonly` | `string` | - |
| <a id="property-grows"></a> `grows` | `readonly` | `string` | - |
| <a id="property-most"></a> `most` | `readonly` | `number` | After so many rounds it does not get any hotter. |

***

### Helper

Somebody who takes no blows, but does something every few rounds.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-enemyid-2"></a> `enemyId` | `readonly` | `string` | The enemy whose moves these are. |
| <a id="property-every"></a> `every` | `readonly` | `number` | It does something in every round that this number divides. |
| <a id="property-nears"></a> `nears` | `readonly` | `string` | What is said a round before. |
| <a id="property-side"></a> `side` | `readonly` | `"party"` \| `"foes"` | The side it is on. |

***

### Kept

What is put aside during a lesson, or a fight that costs nothing.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-bag"></a> `bag` | `readonly` | [`Bag`](../items/bag.md#bag) |
| <a id="property-party"></a> `party` | `readonly` | readonly [`Hero`](../party/hero.md#hero)[] |

***

### Lesson

What can be learned from an enemy. Whoever leads the party takes the lesson alone, and nobody
can fall in it. Afterwards everything is as it was before.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-bag-1"></a> `bag` | `readonly` | [`Bag`](../items/bag.md#bag) | What is in the bag meanwhile. |
| <a id="property-begins"></a> `begins` | `readonly` | `string` | What is told when it begins. |
| <a id="property-level"></a> `level` | `readonly` | `number` | The level it is taken on, whatever the real one is. |
| <a id="property-rounds-1"></a> `rounds` | `readonly` | readonly [`LessonRound`](#lessonround)[] | - |

***

### LessonRound

One round of a lesson.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-due"></a> `due` | `readonly` | `"attack"` \| `"items"` \| `"guard"` \| `"skills"` \| `"flee"` | The only order that can be given in it. |
| <a id="property-how"></a> `how` | `readonly` | `string` | What to do, in plain words. |
| <a id="property-says"></a> `says` | `readonly` | `string` | What the teacher says before it. |
| <a id="property-skillid"></a> `skillId` | `readonly` | `string` | What the enemy does in it, unless it has prepared something else. |

***

### Loan

A temper that somebody has taken off the gear of a hero until the battle is over.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-hero"></a> `hero` | `readonly` | `number` | The place of the hero in the party. |
| <a id="property-slot"></a> `slot` | `readonly` | `"weapon"` \| `"armour"` \| `"shield"` \| `"charm"` | - |
| <a id="property-temper"></a> `temper` | `readonly` | \| `"frost"` \| `"storm"` \| `"keen"` \| `"ember"` \| `"ward"` \| `"steadfast"` \| `"thorn"` \| `"tide"` \| `"mirage"` \| `"wellspring"` \| `"echo"` \| `"hearth"` \| `"last"` | - |

***

### Move

Something an enemy may do in its turn.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-below"></a> `below?` | `readonly` | `number` | If set, it only happens while no more than this share of health is left. |
| <a id="property-every-1"></a> `every?` | `readonly` | `number` | If set, it always happens in every round that this number divides. |
| <a id="property-skillid-1"></a> `skillId` | `readonly` | `string` | - |
| <a id="property-weight"></a> `weight` | `readonly` | `number` | How likely it is compared with the others. |

***

### OpenRiddle

A question that waits for an answer.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-foe"></a> `foe` | `readonly` | `number` | The foe who asked. |
| <a id="property-index"></a> `index` | `readonly` | `number` | Which of its riddles it is. |

***

### Phase

A way of fighting that lasts for some rounds, until the next one begins.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-background-1"></a> `background` | `readonly` | `string` | What is seen behind the fighters meanwhile. |
| <a id="property-begins-1"></a> `begins` | `readonly` | `string` | What is said when it begins. |
| <a id="property-feeds"></a> `feeds?` | `readonly` | `"fire"` \| `"frost"` \| `"storm"` | If set, harm of this kind gives health back meanwhile. |
| <a id="property-high"></a> `high?` | `readonly` | `number` | If set, the enemy is in the air meanwhile. Only arrows, lightning and spells get there, and so many of them bring it down before its time. |
| <a id="property-magic"></a> `magic` | `readonly` | `number` | The share of a spell that gets through. |
| <a id="property-moves-1"></a> `moves` | `readonly` | readonly [`Move`](#move)[] | - |
| <a id="property-nears-1"></a> `nears` | `readonly` | `string` | What is said a round before it begins. |
| <a id="property-picture"></a> `picture?` | `readonly` | `string` | What the enemy looks like meanwhile, if that is not the same as ever. |
| <a id="property-steel"></a> `steel` | `readonly` | `number` | The share of a blow with a weapon that gets through. |
| <a id="property-until"></a> `until?` | `readonly` | `"fire"` | If set, it does not end by itself, but only when fire touches the enemy. Until then, what is said before the next way of fighting is said after every round. |

***

### Phases

Ways of fighting that take turns, each for so many rounds. Their moves replace the others.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-list"></a> `list` | `readonly` | readonly [`Phase`](#phase)[] |
| <a id="property-rounds-2"></a> `rounds` | `readonly` | `number` |

***

### Plates

Armour that comes off piece by piece.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-blocks"></a> `blocks` | `readonly` | `number` | The share of all harm that every plate keeps out while it is there. |
| <a id="property-blows"></a> `blows` | `readonly` | `number` | How many blows each of them takes. |
| <a id="property-count"></a> `count` | `readonly` | `number` | - |
| <a id="property-hastens"></a> `hastens` | `readonly` | `number` | How many more turns in a round come with every plate that is gone. |

***

### Riddle

A question in the middle of a battle.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-answers"></a> `answers` | `readonly` | readonly `string`[] | - |
| <a id="property-question"></a> `question` | `readonly` | `string` | - |
| <a id="property-right"></a> `right` | `readonly` | `number` | The place of the right answer, from 0. |

***

### Riddler

An enemy that asks before every round that a number divides.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-every-2"></a> `every` | `readonly` | `number` |
| <a id="property-list-1"></a> `list` | `readonly` | readonly [`Riddle`](#riddle)[] |
| <a id="property-right-1"></a> `right` | `readonly` | [`Verdict`](#verdict) |
| <a id="property-wrong"></a> `wrong` | `readonly` | [`Verdict`](#verdict) |

***

### Riser

An enemy that gets up again once after it has fallen.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-says-1"></a> `says` | `readonly` | `string` | - |
| <a id="property-share-1"></a> `share` | `readonly` | `number` | The share of its health that it has then. |

***

### Share

How much is left of somebody in a shorter fight, from 0 to 1.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-blows-1"></a> `blows` | `readonly` | `number` | How hard all blows and spells are. |
| <a id="property-health"></a> `health` | `readonly` | `number` | - |

***

### Stance

How somebody fights at the moment, if there are several ways.

#### Extended by

- [`Foe`](#foe)

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-left-1"></a> `left` | `readonly` | `number` | How many rounds it still lasts. |
| <a id="property-lift-1"></a> `lift` | `readonly` | `number` | How many more blows bring them down from the air, or 0 on the ground. |
| <a id="property-phase-1"></a> `phase` | `readonly` | `number` | Which of the ways it is, or -1 if there is only one. |

***

### Thief

An enemy that takes words away. Without the word, nobody can give the order.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-every-3"></a> `every` | `readonly` | `number` | It says which one is next before every round that this number divides, and then takes it. |
| <a id="property-lasts"></a> `lasts` | `readonly` | `number` | For how many rounds the word is gone. |
| <a id="property-returns"></a> `returns` | `readonly` | `string` | What is said when one comes back. |
| <a id="property-words-1"></a> `words` | `readonly` | `Readonly`\<`Record`\<[`OrderWord`](#orderword), \{ `goes`: `string`; `nears`: `string`; \}\>\> | What is said a round before a word is taken, and when it goes. |

***

### Trial

A fight that costs nothing.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-otherwise"></a> `otherwise` | `readonly` | `number` | The line of the script that whoever does not win goes on with. |

***

### Used

What marked gear does once in every battle, and has done already.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-firstblow"></a> `firstBlow` | `readonly` | `boolean` |
| <a id="property-rescue"></a> `rescue` | `readonly` | `boolean` |

***

### Verdict

What comes of an answer: what is said, and what the asker has from it.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-gives"></a> `gives` | `readonly` | readonly ( \| `"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"` \| `"frozen"` \| `"weakened"` \| `"exposed"` \| `"bared"` \| `"carried"` \| `"unnamed"` \| `"shielded"` \| `"roused"`)[] |
| <a id="property-says-2"></a> `says` | `readonly` | `string` |

***

### Who

One fighter: a place in the party or among the foes.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-index-1"></a> `index` | `readonly` | `number` |
| <a id="property-side-1"></a> `side` | `readonly` | `"party"` \| `"foes"` |

***

### Words

The words that orders are given with, as far as somebody takes them away.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-gone"></a> `gone` | `readonly` | `"attack"` \| `"items"` \| `"guard"` \| `"skills"` \| `null` | The one that nobody has at the moment, and for how many more rounds. |
| <a id="property-last"></a> `last` | `readonly` | `"attack"` \| `"items"` \| `"guard"` \| `"skills"` \| `null` | The one that was taken last, which is never the next. |
| <a id="property-left-2"></a> `left` | `readonly` | `number` | - |
| <a id="property-nears-2"></a> `nears` | `readonly` | `"attack"` \| `"items"` \| `"guard"` \| `"skills"` \| `null` | The one that goes after the next round. |

***

### Zone

An area with random battles.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-background-2"></a> `background` | `readonly` | `string` | - |
| <a id="property-groups"></a> `groups` | `readonly` | readonly `object`[] | - |
| <a id="property-id-1"></a> `id` | `readonly` | `string` | - |
| <a id="property-steps"></a> `steps` | `readonly` | readonly \[`number`, `number`\] | The fewest and the most steps from one battle to the next. |

## Type Aliases

### BattleEvent

```ts
type BattleEvent = 
  | {
  formation: Formation;
  names: readonly string[];
  type: "battleStarted";
}
  | {
  foes: readonly string[];
  names: readonly string[];
  type: "foesCame";
}
  | {
  blade?: Element;
  skillId: string;
  type: "skillUsed";
  who: Who;
}
  | {
  itemId: string;
  type: "itemUsed";
  who: Who;
}
  | {
  type: "guarded";
  who: Who;
}
  | {
  status: Status;
  type: "turnLost";
  who: Who;
}
  | {
  type: "orderFailed";
  who: Who;
  why: "silence" | "item" | "word";
}
  | {
  deed: Deed;
  of: Who;
  type: "copied";
  who: Who;
}
  | {
  enemyId: string;
  side: Who["side"];
  skillId: string;
  type: "helped";
}
  | {
  says: string;
  side: Who["side"];
  type: "helpNears";
}
  | {
  enemyId: string;
  type: "wordNears";
  word: OrderWord;
}
  | {
  enemyId: string;
  type: "wordTaken";
  word: OrderWord;
}
  | {
  enemyId: string;
  type: "wordReturned";
  word: OrderWord;
}
  | {
  from: Who;
  slot: GearSlot;
  temper: TemperId;
  type: "borrowed";
  who: Who;
}
  | {
  slot: GearSlot;
  temper: TemperId;
  to: Who;
  type: "gaveBack";
  who: Who;
}
  | {
  amount: number;
  by: Status | "thorn" | null;
  hp: number;
  isCritical: boolean;
  match: "weak" | "strong" | null;
  type: "hurt";
  who: Who;
}
  | {
  amount: number;
  by?: "tide" | "hearth" | "shared" | "fed";
  hp: number;
  type: "healed";
  who: Who;
}
  | {
  amount: number;
  by?: "spring" | "well";
  mp: number;
  type: "magicRestored";
  who: Who;
}
  | {
  mp: number;
  type: "magicSpent";
  who: Who;
}
  | {
  hp: number;
  type: "revived";
  who: Who;
}
  | {
  status: Status;
  type: "afflicted";
  who: Who;
}
  | {
  status: Status;
  type: "cured";
  who: Who;
}
  | {
  amount: number;
  hp: number;
  type: "regrew";
  who: Who;
}
  | {
  type: "regrowthStopped";
  who: Who;
}
  | {
  enemyId: string;
  phase: number;
  type: "phaseBegan";
}
  | {
  enemyId: string;
  phase: number;
  type: "phaseNears";
}
  | {
  left: number;
  type: "coverRaised";
  who: Who;
}
  | {
  left: number;
  type: "coverHeld";
  who: Who;
}
  | {
  type: "coverBroken";
  who: Who;
}
  | {
  left: number;
  type: "plateLost";
  who: Who;
}
  | {
  left: number;
  type: "plateMended";
  who: Who;
}
  | {
  itemId: string | null;
  type: "ate";
  who: Who;
}
  | {
  hp: number;
  type: "rose";
  who: Who;
}
  | {
  heat: number;
  type: "heated";
  who: Who;
}
  | {
  type: "cooled";
  who: Who;
}
  | {
  type: "broughtDown";
  who: Who;
}
  | {
  type: "outOfReach";
  who: Who;
}
  | {
  type: "echoed";
  who: Who;
}
  | {
  type: "missed";
  who: Who;
}
  | {
  type: "endured";
  who: Who;
}
  | {
  status: Status;
  type: "shrugged";
  who: Who;
}
  | {
  status: Status;
  type: "withstood";
  who: Who;
}
  | {
  enemyId: string;
  riddle: number;
  type: "riddleAsked";
  who: Who;
}
  | {
  enemyId: string;
  isRight: boolean;
  type: "riddleAnswered";
  who: Who;
}
  | {
  type: "unaffected";
  who: Who;
}
  | {
  type: "fell";
  who: Who;
}
  | {
  type: "fleeFailed";
}
  | {
  gold: number;
  type: "battleWon";
  xp: number;
}
  | {
  gain: LevelGain;
  index: number;
  type: "levelGained";
}
  | {
  gold: number;
  isTrial?: true;
  type: "battleLost";
}
  | {
  result: BattleResult;
  type: "battleEnded";
};
```

Something that happened in a battle.

#### Union Members

##### Type Literal

```ts
{
  formation: Formation;
  names: readonly string[];
  type: "battleStarted";
}
```

***

##### Type Literal

```ts
{
  foes: readonly string[];
  names: readonly string[];
  type: "foesCame";
}
```

The next foes are there, while everybody else is as they were.

***

##### Type Literal

```ts
{
  blade?: Element;
  skillId: string;
  type: "skillUsed";
  who: Who;
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `blade?` | [`Element`](effects.md#element) | The element that the weapon in hand adds to it, if any. |
| `skillId` | `string` | - |
| `type` | `"skillUsed"` | - |
| `who` | [`Who`](#who) | - |

***

##### Type Literal

```ts
{
  itemId: string;
  type: "itemUsed";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  type: "guarded";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  status: Status;
  type: "turnLost";
  who: Who;
}
```

The turn was lost to a status.

***

##### Type Literal

```ts
{
  type: "orderFailed";
  who: Who;
  why: "silence" | "item" | "word";
}
```

Something in the same round made the order impossible.

***

##### Type Literal

```ts
{
  deed: Deed;
  of: Who;
  type: "copied";
  who: Who;
}
```

Somebody does what a hero has just done.

***

##### Type Literal

```ts
{
  enemyId: string;
  side: Who["side"];
  skillId: string;
  type: "helped";
}
```

Whoever helps one of the sides does something, or is about to.

***

##### Type Literal

```ts
{
  says: string;
  side: Who["side"];
  type: "helpNears";
}
```

***

##### Type Literal

```ts
{
  enemyId: string;
  type: "wordNears";
  word: OrderWord;
}
```

A word will be gone after the next round, is gone, or is back.

***

##### Type Literal

```ts
{
  enemyId: string;
  type: "wordTaken";
  word: OrderWord;
}
```

***

##### Type Literal

```ts
{
  enemyId: string;
  type: "wordReturned";
  word: OrderWord;
}
```

***

##### Type Literal

```ts
{
  from: Who;
  slot: GearSlot;
  temper: TemperId;
  type: "borrowed";
  who: Who;
}
```

A temper went from the gear of a hero to somebody else, or came back.

***

##### Type Literal

```ts
{
  slot: GearSlot;
  temper: TemperId;
  to: Who;
  type: "gaveBack";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  amount: number;
  by: Status | "thorn" | null;
  hp: number;
  isCritical: boolean;
  match: "weak" | "strong" | null;
  type: "hurt";
  who: Who;
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `amount` | `number` | - |
| `by` | [`Status`](effects.md#status) \| `"thorn"` \| `null` | The status or the thorny gear that caused it, or null for a blow. |
| `hp` | `number` | - |
| `isCritical` | `boolean` | - |
| `match` | `"weak"` \| `"strong"` \| `null` | Whether an element did more or less than usual. |
| `type` | `"hurt"` | - |
| `who` | [`Who`](#who) | - |

***

##### Type Literal

```ts
{
  amount: number;
  by?: "tide" | "hearth" | "shared" | "fed";
  hp: number;
  type: "healed";
  who: Who;
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `amount` | `number` | - |
| `by?` | `"tide"` \| `"hearth"` \| `"shared"` \| `"fed"` | Set when it came out of a blow with the tide in the blade, or from a hearth in the gear. An enemy may have it from what the heroes gave each other, or from the very thing that was meant to hurt. |
| `hp` | `number` | - |
| `type` | `"healed"` | - |
| `who` | [`Who`](#who) | - |

***

##### Type Literal

```ts
{
  amount: number;
  by?: "spring" | "well";
  mp: number;
  type: "magicRestored";
  who: Who;
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `amount` | `number` | - |
| `by?` | `"spring"` \| `"well"` | Set when it came from a marked charm, or out of a blow with a wellspring in the blade. |
| `mp` | `number` | - |
| `type` | `"magicRestored"` | - |
| `who` | [`Who`](#who) | - |

***

##### Type Literal

```ts
{
  mp: number;
  type: "magicSpent";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  hp: number;
  type: "revived";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  status: Status;
  type: "afflicted";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  status: Status;
  type: "cured";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  amount: number;
  hp: number;
  type: "regrew";
  who: Who;
}
```

What was cut off has grown back, or could not because of the fire.

***

##### Type Literal

```ts
{
  type: "regrowthStopped";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  enemyId: string;
  phase: number;
  type: "phaseBegan";
}
```

Another way of fighting begins with the next round, or with the one after it.

***

##### Type Literal

```ts
{
  enemyId: string;
  phase: number;
  type: "phaseNears";
}
```

***

##### Type Literal

```ts
{
  left: number;
  type: "coverRaised";
  who: Who;
}
```

A shield went up that can take so many blows.

***

##### Type Literal

```ts
{
  left: number;
  type: "coverHeld";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  type: "coverBroken";
  who: Who;
}
```

The shield is down, and whoever hid behind it loses a turn.

***

##### Type Literal

```ts
{
  left: number;
  type: "plateLost";
  who: Who;
}
```

A plate of armour came off, and so many are left.

***

##### Type Literal

```ts
{
  left: number;
  type: "plateMended";
  who: Who;
}
```

A plate is back in its place, and so many are there now.

***

##### Type Literal

```ts
{
  itemId: string | null;
  type: "ate";
  who: Who;
}
```

An enemy ate something out of the bag, or found nothing there.

***

##### Type Literal

```ts
{
  hp: number;
  type: "rose";
  who: Who;
}
```

An enemy that had fallen is up again.

***

##### Type Literal

```ts
{
  heat: number;
  type: "heated";
  who: Who;
}
```

An enemy hits harder than in the round before, or no harder than at first.

***

##### Type Literal

```ts
{
  type: "cooled";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  type: "broughtDown";
  who: Who;
}
```

What was in the air is on the ground again, before its time and stunned.

***

##### Type Literal

```ts
{
  type: "outOfReach";
  who: Who;
}
```

A blow does not get to somebody in the air.

***

##### Type Literal

```ts
{
  type: "echoed";
  who: Who;
}
```

The blade of whoever struck rings on, and strikes once more.

***

##### Type Literal

```ts
{
  type: "missed";
  who: Who;
}
```

A blow went through a mirage.

***

##### Type Literal

```ts
{
  type: "endured";
  who: Who;
}
```

Marked armour held against what would have been the last blow.

***

##### Type Literal

```ts
{
  status: Status;
  type: "shrugged";
  who: Who;
}
```

A status bounced off a marked shield.

***

##### Type Literal

```ts
{
  status: Status;
  type: "withstood";
  who: Who;
}
```

Somebody who defends does not get a status.

***

##### Type Literal

```ts
{
  enemyId: string;
  riddle: number;
  type: "riddleAsked";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  enemyId: string;
  isRight: boolean;
  type: "riddleAnswered";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  type: "unaffected";
  who: Who;
}
```

Nothing about them needed changing.

***

##### Type Literal

```ts
{
  type: "fell";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  type: "fleeFailed";
}
```

***

##### Type Literal

```ts
{
  gold: number;
  type: "battleWon";
  xp: number;
}
```

***

##### Type Literal

```ts
{
  gain: LevelGain;
  index: number;
  type: "levelGained";
}
```

***

##### Type Literal

```ts
{
  gold: number;
  isTrial?: true;
  type: "battleLost";
}
```

Without a loss when the fight costs nothing. Then nobody is carried anywhere, either.

***

##### Type Literal

```ts
{
  result: BattleResult;
  type: "battleEnded";
}
```

Always the last event of a battle.

***

### BattleResult

```ts
type BattleResult = "won" | "lost" | "fled" | "scene";
```

How a battle ended.

***

### Conditions

```ts
type Conditions = Readonly<Partial<Record<Status, number>>>;
```

What a fighter suffers from, with the rounds that are left.

***

### Deed

```ts
type Deed = 
  | {
  skillId: string;
  type: "skill";
}
  | {
  itemId: string;
  type: "item";
}
  | {
  type: "guard";
};
```

What somebody did in a turn.

***

### Order

```ts
type Order = 
  | {
  skillId: string;
  target: number;
  type: "skill";
}
  | {
  itemId: string;
  target: number;
  type: "item";
}
  | {
  type: "guard";
};
```

What a hero is told to do in a round.

***

### OrderWord

```ts
type OrderWord = typeof ORDER_WORDS[number];
```

One of the words.

***

### Resistance

```ts
type Resistance = Readonly<Partial<Record<Element, 0.5 | 1.5>>>;
```

Elements that do half as much as usual, or half as much again.

## Variables

### ALL\_WORDS

```ts
const ALL_WORDS: Words;
```

All words are there.

***

### ORDER\_WORDS

```ts
const ORDER_WORDS: readonly ["attack", "skills", "items", "guard"];
```

The four words that orders are given with.

## Functions

### movesOf()

```ts
function movesOf(__namedParameters): readonly Move[];
```

Everything an enemy may ever do.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Enemy`](#enemy) |

#### Returns

readonly [`Move`](#move)[]

***

### stanceIn()

```ts
function stanceIn(phases, phase): Stance;
```

How an enemy stands when one of its ways of fighting begins.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `phases` | [`Phases`](#phases) \| `undefined` |
| `phase` | `number` |

#### Returns

[`Stance`](#stance)

***

### wordOf()

```ts
function wordOf(order): "attack" | "items" | "guard" | "skills";
```

The word that an order is given with.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `order` | [`Order`](#order) |

#### Returns

`"attack"` \| `"items"` \| `"guard"` \| `"skills"`
