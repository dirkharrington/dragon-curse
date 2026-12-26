# journal/journal

## Interfaces

### Note

Something to say as soon as the story allows it.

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
| <a id="property-done"></a> `done` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] \| `null` | What ends it, or null while its end has not been written yet. |
| <a id="property-from"></a> `from` | `readonly` | `string` | Who asked for it. |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-notes"></a> `notes` | `readonly` | readonly [`Note`](#note)[] | What to do next. The last one that fits counts, and the quest is known from the first one on. |

***

### QuestEntry

A quest as the journal shows it.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-isdone"></a> `isDone` | `readonly` | `boolean` |
| <a id="property-note"></a> `note` | `readonly` | `string` |
| <a id="property-quest"></a> `quest` | `readonly` | [`Quest`](#quest) |

***

### Secret

Something hidden.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about"></a> `about` | `readonly` | `string` | What it was, once it is found. |
| <a id="property-clues"></a> `clues` | `readonly` | readonly [`Note`](#note)[] | What people or books say about it. The last one that was heard counts. |
| <a id="property-found"></a> `found` | `readonly` | `string` | The story flag that is set when it is found. |
| <a id="property-id-1"></a> `id` | `readonly` | `string` | - |
| <a id="property-name-1"></a> `name` | `readonly` | `string` | - |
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
