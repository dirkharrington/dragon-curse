# battle/effects

## Interfaces

### Skill

Something a fighter can do. The plain attack is one of them.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-cost"></a> `cost` | `readonly` | `number` | What it costs in magic. |
| <a id="property-description"></a> `description` | `readonly` | `string` | - |
| <a id="property-effects"></a> `effects` | `readonly` | readonly [`Effect`](#effect)[] | - |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-says"></a> `says` | `readonly` | `string` | What the screen says, with `{name}` for whoever uses it. |
| <a id="property-target"></a> `target` | `readonly` | [`Target`](#target) | - |

***

### StatusRule

How a status behaves.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-deals"></a> `deals` | `readonly` | `number` | The share of all harm that its bearer does. |
| <a id="property-endswhenhelped"></a> `endsWhenHelped` | `readonly` | `boolean` | Whether it ends when a friend does anything at all for whoever has it. |
| <a id="property-endswhenhit"></a> `endsWhenHit` | `readonly` | `boolean` | Whether a blow ends it. |
| <a id="property-hurts"></a> `hurts` | `readonly` | `number` | The share of all health it costs at the end of every round. |
| <a id="property-isheld"></a> `isHeld` | `readonly` | `boolean` | Whether an enemy does it to one hero at a time, and never to the last who stands. It is over as soon as that enemy is beaten. |
| <a id="property-iswarded"></a> `isWarded` | `readonly` | `boolean` | Whether somebody who defends is safe from it. |
| <a id="property-mutes"></a> `mutes` | `readonly` | `boolean` | Whether it stops skills that cost magic. |
| <a id="property-renews"></a> `renews` | `readonly` | `boolean` | Whether it can be given again before it has ended, and then lasts as long as at first. |
| <a id="property-rounds"></a> `rounds` | `readonly` | readonly \[`number`, `number`\] | The fewest and the most rounds it lasts. |
| <a id="property-skipsturn"></a> `skipsTurn` | `readonly` | `boolean` | Whether it costs the turn. |
| <a id="property-takes"></a> `takes` | `readonly` | `number` | The share of all harm that gets through to its bearer. |
| <a id="property-thaws"></a> `thaws` | `readonly` | `boolean` | Whether fire ends it, whoever it comes from. |

## Type Aliases

### Effect

```ts
type Effect = 
  | {
  breaks?: true;
  element: Element | null;
  power: number;
  reaches?: true;
  type: "strike";
}
  | {
  amount: number;
  element: Element | null;
  perWisdom: number;
  type: "blast";
}
  | {
  amount: number;
  perWisdom: number;
  type: "heal";
}
  | {
  amount: number;
  type: "restore";
}
  | {
  chance: number;
  status: Status;
  type: "afflict";
}
  | {
  statuses: readonly Status[];
  type: "cure";
}
  | {
  share: number;
  type: "revive";
}
  | {
  blows: number;
  type: "cover";
}
  | {
  type: "standBefore";
}
  | {
  type: "borrow";
}
  | {
  type: "mend";
}
  | {
  times: number;
  type: "eat";
}
  | {
  next: string;
  type: "windUp";
}
  | {
  steps: number;
  type: "repel";
};
```

One thing that a skill or an item does to its target.

#### Union Members

##### Type Literal

```ts
{
  breaks?: true;
  element: Element | null;
  power: number;
  reaches?: true;
  type: "strike";
}
```

A blow with the weapon. Defence softens it. One that `breaks` ends any cover, or takes a
plate off, at once. One that `reaches` gets to somebody in the air.

***

##### Type Literal

```ts
{
  amount: number;
  element: Element | null;
  perWisdom: number;
  type: "blast";
}
```

Harm that armour does not stop, such as fire.

***

##### Type Literal

```ts
{
  amount: number;
  perWisdom: number;
  type: "heal";
}
```

Gives back health: a fixed amount, and more for each point of wisdom.

***

##### Type Literal

```ts
{
  amount: number;
  type: "restore";
}
```

Gives back magic.

***

##### Type Literal

```ts
{
  chance: number;
  status: Status;
  type: "afflict";
}
```

***

##### Type Literal

```ts
{
  statuses: readonly Status[];
  type: "cure";
}
```

***

##### Type Literal

```ts
{
  share: number;
  type: "revive";
}
```

Brings back someone who has fallen, with a share of all health.

***

##### Type Literal

```ts
{
  blows: number;
  type: "cover";
}
```

Hides behind a shield that lets little through, until this many blows have worn it down.

***

##### Type Literal

```ts
{
  type: "standBefore";
}
```

Steps in front of the others, behind a guard, and takes every blow that is meant for one of them.

***

##### Type Literal

```ts
{
  type: "borrow";
}
```

Takes a temper off the gear of a hero, and uses it until a blow that `breaks` gets it back.

***

##### Type Literal

```ts
{
  type: "mend";
}
```

Puts a plate back on that has come off.

***

##### Type Literal

```ts
{
  times: number;
  type: "eat";
}
```

Eats something out of the bag, most likely what there is most of. If it is good for wounds, it does so many
times as much for the enemy. Anything else does not agree with it, and costs a turn.

***

##### Type Literal

```ts
{
  next: string;
  type: "windUp";
}
```

Prepares another skill for the next round, as a warning.

***

##### Type Literal

```ts
{
  steps: number;
  type: "repel";
}
```

Keeps wild creatures away for a number of steps. Only works outside battles.

***

### Element

```ts
type Element = typeof ELEMENTS[number];
```

One of the elements.

***

### Status

```ts
type Status = typeof STATUSES[number];
```

One of the statuses.

***

### Target

```ts
type Target = "one-foe" | "all-foes" | "one-ally" | "all-allies" | "self";
```

Who a skill or an item is meant for, seen from whoever uses it.

## Variables

### ATTACK

```ts
const ATTACK: "attack" = 'attack';
```

The skill behind the plain Attack command.

***

### ELEMENTS

```ts
const ELEMENTS: readonly ["fire", "frost", "storm"];
```

What a blow can be made of, apart from plain steel.

***

### STATUS\_RULES

```ts
const STATUS_RULES: Readonly<Record<Status, StatusRule>>;
```

The rules for every status.

***

### STATUSES

```ts
const STATUSES: readonly ["poison", "burn", "sleep", "silence", "stun", "frozen", "weakened", "exposed", "bared", "carried", "unnamed", "shielded", "roused"];
```

What can be wrong with a fighter for a few rounds, and the two things that can be right.
