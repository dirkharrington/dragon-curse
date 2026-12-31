# journal/journal

## Interfaces

### Ending

One of the ways in which the story can end.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about"></a> `about` | `readonly` | `string` | What happened, once it has been seen. |
| <a id="property-clue"></a> `clue` | `readonly` | `string` | What to say about it while only the other one has been seen. |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-now"></a> `now` | `readonly` | `string` | The story flag that is set from its last battle until the credits are over. |
| <a id="property-picture"></a> `picture?` | `readonly` | `string` | What the title screen looks like once it has been seen, if it changes. |
| <a id="property-seen"></a> `seen` | `readonly` | `string` | The story flag that is set for good when it has been seen. |

***

### Note

Something to say as soon as the story allows it.

#### Extended by

- [`QuestNote`](#questnote)

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-text"></a> `text` | `readonly` | `string` |
| <a id="property-when"></a> `when` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] |

***

### Quest

Something people ask of the hero.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-done"></a> `done` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | What ends it. |
| <a id="property-from"></a> `from` | `readonly` | `string` | Who asked for it. |
| <a id="property-id-1"></a> `id` | `readonly` | `string` | - |
| <a id="property-name-1"></a> `name` | `readonly` | `string` | - |
| <a id="property-notes"></a> `notes` | `readonly` | readonly [`QuestNote`](#questnote)[] | What to do next. The last one that fits counts, and the quest is known from the first one on. |

***

### QuestEntry

A quest as the journal shows it.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-isdone"></a> `isDone` | `readonly` | `boolean` | - |
| <a id="property-note"></a> `note` | `readonly` | `string` | - |
| <a id="property-quest"></a> `quest` | `readonly` | [`Quest`](#quest) | - |
| <a id="property-region"></a> `region` | `readonly` | `string` | Where it goes on, or where it ended. |

***

### QuestNote

What to do next, and where.

#### Extends

- [`Note`](#note)

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-region-1"></a> `region` | `readonly` | `string` | The part of the world in which it goes on. | - |
| <a id="property-text-1"></a> `text` | `readonly` | `string` | - | [`Note`](#note).[`text`](#property-text) |
| <a id="property-when-1"></a> `when` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | - | [`Note`](#note).[`when`](#property-when) |

***

### Rematch

A fight that can be fought once more after the story, and the mark that it leaves.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about-1"></a> `about` | `readonly` | `string` | What is different this time. |
| <a id="property-clues"></a> `clues` | `readonly` | readonly [`Note`](#note)[] | What to say about it while it cannot be fought yet. The last one that fits counts. |
| <a id="property-enemyid"></a> `enemyId` | `readonly` | `string` \| `null` | The enemy, unless it is about more than one. |
| <a id="property-id-2"></a> `id` | `readonly` | `string` | - |
| <a id="property-name-2"></a> `name` | `readonly` | `string` | - |
| <a id="property-open"></a> `open` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | What has to have happened before it can be fought. |
| <a id="property-won"></a> `won` | `readonly` | `string` | The story flag that is set for good when it has been won. |

***

### Secret

Something hidden.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about-2"></a> `about` | `readonly` | `string` | What it was, once it is found. |
| <a id="property-clues-1"></a> `clues` | `readonly` | readonly [`Note`](#note)[] | What people or books say about it. The last one that was heard counts. |
| <a id="property-found"></a> `found` | `readonly` | `string` | The story flag that is set when it is found. |
| <a id="property-id-3"></a> `id` | `readonly` | `string` | - |
| <a id="property-name-3"></a> `name` | `readonly` | `string` | - |
| <a id="property-place"></a> `place` | `readonly` | `string` | - |

## Functions

### countFound()

```ts
function countFound(flags, secrets): number;
```

How many of the secrets have been found.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags` | [`Flags`](../state/conditions.md#flags) |
| `secrets` | readonly [`Secret`](#secret)[] |

#### Returns

`number`

***

### knownQuests()

```ts
function knownQuests(flags, quests): readonly QuestEntry[];
```

The quests the party has heard of: first the open ones, then those that are done.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags` | [`Flags`](../state/conditions.md#flags) |
| `quests` | readonly [`Quest`](#quest)[] |

#### Returns

readonly [`QuestEntry`](#questentry)[]

***

### lastNote()

```ts
function lastNote(flags, notes): string | null;
```

The last note that fits, or null if there is none yet.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags` | [`Flags`](../state/conditions.md#flags) |
| `notes` | readonly [`Note`](#note)[] |

#### Returns

`string` \| `null`
