# battle/battle

## Interfaces

### Battle

A battle between two rounds, waiting for orders.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-conditions"></a> `conditions` | `readonly` | readonly `Readonly`\<`Partial`\<`Record`\<`"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"`, `number`\>\>\>[] | What each hero suffers from, in the order of the party. |
| <a id="property-escapes"></a> `escapes` | `readonly` | `number` | - |
| <a id="property-foes"></a> `foes` | `readonly` | readonly [`Foe`](#foe)[] | - |
| <a id="property-formation"></a> `formation` | `readonly` | [`Formation`](#formation) | - |
| <a id="property-round"></a> `round` | `readonly` | `number` | The round that comes next, from 1. |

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
| <a id="property-drop"></a> `drop` | `readonly` | \| \{ `chance`: `number`; `itemId`: `string`; \} \| `null` | - |
| <a id="property-elements"></a> `elements` | `readonly` | [`Resistance`](#resistance) | How much of each element gets through, if it is not the usual amount. |
| <a id="property-gold"></a> `gold` | `readonly` | `number` | - |
| <a id="property-hp"></a> `hp` | `readonly` | `number` | - |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-immune"></a> `immune` | `readonly` | readonly (`"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"`)[] | - |
| <a id="property-isboss"></a> `isBoss` | `readonly` | `boolean` | - |
| <a id="property-islisted"></a> `isListed` | `readonly` | `boolean` | Whether the journal has a line for it. |
| <a id="property-moves"></a> `moves` | `readonly` | readonly [`Move`](#move)[] | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-wisdom"></a> `wisdom` | `readonly` | `number` | - |
| <a id="property-xp"></a> `xp` | `readonly` | `number` | - |

***

### Foe

An enemy in a battle.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-conditions-1"></a> `conditions` | `readonly` | [`Conditions`](#conditions) | - |
| <a id="property-cover"></a> `cover` | `readonly` | `number` | How many more blows its shield can take, or 0 without one. |
| <a id="property-enemyid-1"></a> `enemyId` | `readonly` | `string` | - |
| <a id="property-hp-1"></a> `hp` | `readonly` | `number` | - |
| <a id="property-name-1"></a> `name` | `readonly` | `string` | The name with a letter when there are several of a kind. |
| <a id="property-prepared"></a> `prepared` | `readonly` | `string` \| `null` | The skill it has prepared, if it gave a warning. |

***

### Formation

Who fights, and where.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-background"></a> `background` | `readonly` | `string` | - |
| <a id="property-canflee"></a> `canFlee` | `readonly` | `boolean` | - |
| <a id="property-foes-1"></a> `foes` | `readonly` | readonly `string`[] | - |
| <a id="property-rounds"></a> `rounds?` | `readonly` | `number` | A scene of the story ends after so many rounds, and nobody can fall before that. |

***

### Move

Something an enemy may do in its turn.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-below"></a> `below?` | `readonly` | `number` | If set, it only happens while no more than this share of health is left. |
| <a id="property-every"></a> `every?` | `readonly` | `number` | If set, it always happens in every round that this number divides. |
| <a id="property-skillid"></a> `skillId` | `readonly` | `string` | - |
| <a id="property-weight"></a> `weight` | `readonly` | `number` | How likely it is compared with the others. |

***

### Who

One fighter: a place in the party or among the foes.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-index"></a> `index` | `readonly` | `number` |
| <a id="property-side"></a> `side` | `readonly` | `"party"` \| `"foes"` |

***

### Zone

An area with random battles.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-background-1"></a> `background` | `readonly` | `string` | - |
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
  why: "silence" | "item";
}
  | {
  amount: number;
  by: Status | null;
  hp: number;
  isCritical: boolean;
  match: "weak" | "strong" | null;
  type: "hurt";
  who: Who;
}
  | {
  amount: number;
  hp: number;
  type: "healed";
  who: Who;
}
  | {
  amount: number;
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
  skillId: string;
  type: "skillUsed";
  who: Who;
}
```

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
  why: "silence" | "item";
}
```

Something in the same round made the order impossible.

***

##### Type Literal

```ts
{
  amount: number;
  by: Status | null;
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
| `by` | [`Status`](effects.md#status) \| `null` | The status that caused it, or null for a blow. |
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
  hp: number;
  type: "healed";
  who: Who;
}
```

***

##### Type Literal

```ts
{
  amount: number;
  mp: number;
  type: "magicRestored";
  who: Who;
}
```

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
  type: "battleLost";
}
```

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

### Resistance

```ts
type Resistance = Readonly<Partial<Record<Element, 0.5 | 1.5>>>;
```

Elements that do half as much as usual, or half as much again.
