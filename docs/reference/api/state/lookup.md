# state/lookup

## Functions

### lookup()

```ts
function lookup<T>(
   table, 
   id, 
   what
): T;
```

Looks up an entry that has to exist, and says which one is missing if not.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-t"></a> `T` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `table` | `Readonly`\<`Record`\<`string`, `T`\>\> |
| `id` | `string` |
| `what` | `string` |

#### Returns

`T`
