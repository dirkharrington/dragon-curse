/** Looks up an entry that has to exist, and says which one is missing if not. */
export function lookup<T>(table: Readonly<Record<string, T>>, id: string, what: string): T {
  const found = Object.hasOwn(table, id) ? table[id] : undefined;
  if (found === undefined) {
    throw new Error(`There is no ${what} called "${id}"`);
  }
  return found;
}
