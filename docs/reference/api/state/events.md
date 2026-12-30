# state/events

## Interfaces

### Outcome

A new state, with everything that happened on the way to it.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-events"></a> `events` | `readonly` | readonly [`GameEvent`](#gameevent)[] |
| <a id="property-state"></a> `state` | `readonly` | [`GameState`](state.md#gamestate) |

## Type Aliases

### Command

```ts
type Command = 
  | {
  direction: Direction;
  encounterRate?: number;
  type: "move";
}
  | {
  type: "interact";
}
  | {
  type: "continue";
}
  | {
  option: number;
  type: "choose";
}
  | {
  difficulty?: Difficulty;
  orders: readonly Order[];
  type: "fight";
}
  | {
  difficulty?: Difficulty;
  type: "flee";
}
  | {
  option: number;
  type: "answer";
}
  | {
  itemId: string;
  target: number;
  type: "useItem";
}
  | {
  skillId: string;
  target: number;
  type: "useSkill";
  user: number;
}
  | {
  hero: number;
  piece: number | null;
  slot: GearSlot;
  type: "equip";
}
  | {
  count: number;
  itemId: string;
  type: "buy";
}
  | {
  count: number;
  itemId: string;
  type: "sell";
}
  | {
  piece: number;
  type: "sellGear";
}
  | {
  place: GearPlace;
  type: "upgrade";
}
  | {
  place: GearPlace;
  temper: TemperId;
  type: "temper";
}
  | {
  type: "spell";
  word: string;
}
  | {
  placeId: string;
  type: "travel";
};
```

Something the player asks for.

#### Union Members

##### Type Literal

```ts
{
  direction: Direction;
  encounterRate?: number;
  type: "move";
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `direction` | [`Direction`](../world/direction.md#direction) | - |
| `encounterRate?` | `number` | How much the step counts towards the next battle. Less means fewer battles. |
| `type` | `"move"` | - |

***

##### Type Literal

```ts
{
  type: "interact";
}
```

***

##### Type Literal

```ts
{
  type: "continue";
}
```

Goes on after a line of text, a found item, a pause, a battle or a visit to a shop, a forge or a shrine.

***

##### Type Literal

```ts
{
  option: number;
  type: "choose";
}
```

***

##### Type Literal

```ts
{
  difficulty?: Difficulty;
  orders: readonly Order[];
  type: "fight";
}
```

Plays a round of a battle, with one order for each hero.

| Name | Type | Description |
| ------ | ------ | ------ |
| `difficulty?` | [`Difficulty`](../battle/difficulty.md#difficulty) | How hard the enemies hit in this round. Without it, as hard as ever. |
| `orders` | readonly [`Order`](../battle/battle.md#order)[] | - |
| `type` | `"fight"` | - |

***

##### Type Literal

```ts
{
  difficulty?: Difficulty;
  type: "flee";
}
```

Tries to run away. If that fails, the enemies hit as hard as in any other round.

***

##### Type Literal

```ts
{
  option: number;
  type: "answer";
}
```

Answers a riddle in the middle of a battle.

***

##### Type Literal

```ts
{
  itemId: string;
  target: number;
  type: "useItem";
}
```

***

##### Type Literal

```ts
{
  skillId: string;
  target: number;
  type: "useSkill";
  user: number;
}
```

***

##### Type Literal

```ts
{
  hero: number;
  piece: number | null;
  slot: GearSlot;
  type: "equip";
}
```

Wears a piece from the armoury, or nothing.

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  type: "buy";
}
```

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  type: "sell";
}
```

***

##### Type Literal

```ts
{
  piece: number;
  type: "sellGear";
}
```

***

##### Type Literal

```ts
{
  place: GearPlace;
  type: "upgrade";
}
```

Makes a piece of gear one level better, at a forge.

***

##### Type Literal

```ts
{
  place: GearPlace;
  temper: TemperId;
  type: "temper";
}
```

***

##### Type Literal

```ts
{
  type: "spell";
  word: string;
}
```

Says a word that was put together.

***

##### Type Literal

```ts
{
  placeId: string;
  type: "travel";
}
```

Goes from one shrine to another.

***

### GameEvent

```ts
type GameEvent = 
  | {
  direction: Direction;
  from: Point;
  to: Point;
  type: "moved";
}
  | {
  direction: Direction;
  type: "blocked";
}
  | {
  to: Position;
  type: "mapChanged";
}
  | {
  actorId: string;
  direction: Direction;
  type: "actorTurned";
}
  | {
  scriptId: string;
  type: "scriptStarted";
}
  | {
  speaker: string | null;
  text: string;
  type: "said";
}
  | {
  options: readonly string[];
  speaker: string | null;
  text: string;
  type: "asked";
}
  | {
  flag: string;
  isSet: boolean;
  type: "flagChanged";
}
  | {
  count: number;
  itemId: string;
  type: "itemGained";
}
  | {
  itemId: string;
  type: "bagFull";
}
  | {
  amount: number;
  type: "goldGained";
}
  | {
  amount: number;
  type: "goldPaid";
}
  | {
  type: "xpGained";
  xp: number;
}
  | {
  type: "rested";
}
  | {
  shopId: string;
  type: "shopOpened";
}
  | {
  count: number;
  itemId: string;
  type: "bought";
}
  | {
  count: number;
  itemId: string;
  type: "sold";
}
  | {
  index: number;
  itemId: string | null;
  slot: GearSlot;
  type: "equipped";
}
  | {
  heroId: string;
  type: "joined";
}
  | {
  count: number;
  itemId: string;
  type: "itemTaken";
}
  | {
  type: "forgeOpened";
}
  | {
  type: "travelOpened";
}
  | {
  type: "spellOpened";
}
  | {
  isRight: boolean;
  type: "spelled";
}
  | {
  type: "creditsBegan";
}
  | {
  itemId: string;
  level: number;
  type: "upgraded";
}
  | {
  itemId: string;
  temper: TemperId;
  type: "tempered";
}
  | {
  piece: GearPiece;
  type: "reforged";
}
  | {
  type: "hadNoEffect";
}
  | {
  type: "repellentFaded";
}
  | {
  soundId: string;
  type: "soundPlayed";
}
  | {
  ms: number;
  type: "waited";
}
  | {
  chapter: number;
  type: "chapterBegan";
}
  | {
  songId: string | null;
  type: "musicChanged";
}
  | {
  actorId: string;
  type: "actorWalked";
  way: readonly Direction[];
}
  | {
  type: "looked";
  way: readonly Direction[];
}
  | {
  ms: number;
  type: "shook";
}
  | {
  ms: number;
  type: "flashed";
}
  | {
  scriptId: string;
  type: "scriptEnded";
}
  | BattleEvent;
```

Something that happened, for the screen to show and the speakers to play.

#### Union Members

##### Type Literal

```ts
{
  direction: Direction;
  from: Point;
  to: Point;
  type: "moved";
}
```

***

##### Type Literal

```ts
{
  direction: Direction;
  type: "blocked";
}
```

***

##### Type Literal

```ts
{
  to: Position;
  type: "mapChanged";
}
```

***

##### Type Literal

```ts
{
  actorId: string;
  direction: Direction;
  type: "actorTurned";
}
```

***

##### Type Literal

```ts
{
  scriptId: string;
  type: "scriptStarted";
}
```

***

##### Type Literal

```ts
{
  speaker: string | null;
  text: string;
  type: "said";
}
```

***

##### Type Literal

```ts
{
  options: readonly string[];
  speaker: string | null;
  text: string;
  type: "asked";
}
```

***

##### Type Literal

```ts
{
  flag: string;
  isSet: boolean;
  type: "flagChanged";
}
```

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  type: "itemGained";
}
```

***

##### Type Literal

```ts
{
  itemId: string;
  type: "bagFull";
}
```

***

##### Type Literal

```ts
{
  amount: number;
  type: "goldGained";
}
```

***

##### Type Literal

```ts
{
  amount: number;
  type: "goldPaid";
}
```

***

##### Type Literal

```ts
{
  type: "xpGained";
  xp: number;
}
```

Everyone has learned something without a battle.

***

##### Type Literal

```ts
{
  type: "rested";
}
```

Everyone has all their health and magic back.

***

##### Type Literal

```ts
{
  shopId: string;
  type: "shopOpened";
}
```

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  type: "bought";
}
```

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  type: "sold";
}
```

***

##### Type Literal

```ts
{
  index: number;
  itemId: string | null;
  slot: GearSlot;
  type: "equipped";
}
```

***

##### Type Literal

```ts
{
  heroId: string;
  type: "joined";
}
```

Somebody belongs to the party from now on.

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  type: "itemTaken";
}
```

***

##### Type Literal

```ts
{
  type: "forgeOpened";
}
```

***

##### Type Literal

```ts
{
  type: "travelOpened";
}
```

***

##### Type Literal

```ts
{
  type: "spellOpened";
}
```

***

##### Type Literal

```ts
{
  isRight: boolean;
  type: "spelled";
}
```

***

##### Type Literal

```ts
{
  type: "creditsBegan";
}
```

***

##### Type Literal

```ts
{
  itemId: string;
  level: number;
  type: "upgraded";
}
```

***

##### Type Literal

```ts
{
  itemId: string;
  temper: TemperId;
  type: "tempered";
}
```

***

##### Type Literal

```ts
{
  piece: GearPiece;
  type: "reforged";
}
```

A piece of gear has become another one.

***

##### Type Literal

```ts
{
  type: "hadNoEffect";
}
```

An item or a skill would have changed nothing, so it was not used.

***

##### Type Literal

```ts
{
  type: "repellentFaded";
}
```

***

##### Type Literal

```ts
{
  soundId: string;
  type: "soundPlayed";
}
```

***

##### Type Literal

```ts
{
  ms: number;
  type: "waited";
}
```

***

##### Type Literal

```ts
{
  chapter: number;
  type: "chapterBegan";
}
```

***

##### Type Literal

```ts
{
  songId: string | null;
  type: "musicChanged";
}
```

***

##### Type Literal

```ts
{
  actorId: string;
  type: "actorWalked";
  way: readonly Direction[];
}
```

***

##### Type Literal

```ts
{
  type: "looked";
  way: readonly Direction[];
}
```

The camera moves away from the hero, or back if there is no way.

***

##### Type Literal

```ts
{
  ms: number;
  type: "shook";
}
```

***

##### Type Literal

```ts
{
  ms: number;
  type: "flashed";
}
```

***

##### Type Literal

```ts
{
  scriptId: string;
  type: "scriptEnded";
}
```

***

[`BattleEvent`](../battle/battle.md#battleevent)
