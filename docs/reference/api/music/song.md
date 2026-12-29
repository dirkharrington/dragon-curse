# music/song

## Interfaces

### Cue

A note that has to be played, and how.

#### Extends

- [`Note`](#note)

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-at"></a> `at` | `readonly` | `number` | - | [`Note`](#note).[`at`](#property-at-1) |
| <a id="property-pitch"></a> `pitch` | `readonly` | `number` | Pitch in hertz. For noise, how bright it is. | [`Note`](#note).[`pitch`](#property-pitch-1) |
| <a id="property-seconds"></a> `seconds` | `readonly` | `number` | - | [`Note`](#note).[`seconds`](#property-seconds-1) |
| <a id="property-volume"></a> `volume` | `readonly` | `number` | - | - |
| <a id="property-wave"></a> `wave` | `readonly` | `"square"` \| `"soft"` \| `"triangle"` \| `"noise"` | - | - |

***

### Note

One note, in seconds from the start of the song.

#### Extended by

- [`Cue`](#cue)

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-at-1"></a> `at` | `readonly` | `number` | - |
| <a id="property-pitch-1"></a> `pitch` | `readonly` | `number` | Pitch in hertz. For noise, how bright it is. |
| <a id="property-seconds-1"></a> `seconds` | `readonly` | `number` | - |

***

### Song

A piece of music or a sound effect.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-loop"></a> `loop` | `readonly` | `boolean` |
| <a id="property-seconds-2"></a> `seconds` | `readonly` | `number` |
| <a id="property-voices"></a> `voices` | `readonly` | readonly [`Voice`](#voice)[] |

***

### Voice

One instrument and everything it plays, in order.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-notes"></a> `notes` | `readonly` | readonly [`Note`](#note)[] | - |
| <a id="property-volume-1"></a> `volume` | `readonly` | `number` | From 0, silent, to 1. |
| <a id="property-wave-1"></a> `wave` | `readonly` | `"square"` \| `"soft"` \| `"triangle"` \| `"noise"` | - |

## Type Aliases

### Wave

```ts
type Wave = typeof WAVES[number];
```

One of the sounds a voice can make.

## Variables

### WAVES

```ts
const WAVES: readonly ["square", "soft", "triangle", "noise"];
```

The sounds a voice can make.

## Functions

### cuesBetween()

```ts
function cuesBetween(
   song, 
   from, 
   to
): readonly Cue[];
```

The notes that start from `from` up to, but not including, `to`. Times go on
counting when a song loops, so the caller never has to know that it did.
This is asked in every frame, so it looks notes up instead of going through all of them.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `song` | [`Song`](#song) |
| `from` | `number` |
| `to` | `number` |

#### Returns

readonly [`Cue`](#cue)[]
