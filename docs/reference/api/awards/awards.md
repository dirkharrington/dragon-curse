# awards/awards

## Interfaces

### Award

Something to be proud of. It is worth nothing at all.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about"></a> `about` | `readonly` | `string` | What there is to say once it is won. |
| <a id="property-hint"></a> `hint?` | `readonly` | `string` | What to say instead of the name and the task, if they would give something away. |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-isgrand"></a> `isGrand?` | `readonly` | `boolean` | Whether winning it is worth stopping for. |
| <a id="property-kind"></a> `kind` | `readonly` | [`AwardKind`](#awardkind) | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-proof"></a> `proof` | `readonly` | [`Proof`](#proof) | - |
| <a id="property-task"></a> `task` | `readonly` | `string` | What to do for it. |

***

### AwardContent

What it takes to look into a game.

#### Extends

- `Pick`\<[`Content`](../state/state.md#content), `"enemies"`\>

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-enemies"></a> `enemies` | `readonly` | `Readonly`\<`Record`\<`string`, [`Enemy`](../battle/battle.md#enemy)\>\> | [`Content`](../state/state.md#content).[`enemies`](../state/state.md#property-enemies) |
| <a id="property-quests"></a> `quests` | `readonly` | readonly [`Quest`](../journal/journal.md#quest)[] | - |
| <a id="property-secrets"></a> `secrets` | `readonly` | readonly [`Secret`](../journal/journal.md#secret)[] | - |

***

### Progress

How far somebody is.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-have"></a> `have` | `readonly` | `number` |
| <a id="property-want"></a> `want` | `readonly` | `number` |

## Type Aliases

### AwardKind

```ts
type AwardKind = "story" | "finding" | "skill" | "nonsense";
```

What awards are for.

***

### Measure

```ts
type Measure = 
  | "secrets"
  | "quests"
  | "creatures"
  | "beaten"
  | "places"
  | "steps"
  | "gold"
  | "level"
  | "finished"
  | "worn"
  | "tempered";
```

What can be counted in a game.

***

### Proof

```ts
type Proof = 
  | {
  flags: readonly string[];
  type: "flags";
}
  | {
  chapter: number;
  type: "chapter";
}
  | {
  least: number;
  of: Measure;
  type: "count";
}
  | {
  feat: FeatId;
  type: "feat";
};
```

How to tell that somebody has done something.

#### Union Members

##### Type Literal

```ts
{
  flags: readonly string[];
  type: "flags";
}
```

***

##### Type Literal

```ts
{
  chapter: number;
  type: "chapter";
}
```

A chapter is over when the next one has begun.

***

##### Type Literal

```ts
{
  least: number;
  of: Measure;
  type: "count";
}
```

***

##### Type Literal

```ts
{
  feat: FeatId;
  type: "feat";
}
```

No game proves it. Somebody has to see it.

## Functions

### progressOf()

```ts
function progressOf(
   content, 
   state, 
   proof
): Progress;
```

How far a game is on the way to an award.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`AwardContent`](#awardcontent) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `proof` | [`Proof`](#proof) |

#### Returns

[`Progress`](#progress)

***

### provenBy()

```ts
function provenBy(
   content, 
   state, 
   awards
): readonly Award[];
```

The awards that a game deserves for what it is, whatever anybody has seen of it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`AwardContent`](#awardcontent) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `awards` | readonly [`Award`](#award)[] |

#### Returns

readonly [`Award`](#award)[]
