/** Several files in one, and where each of them is: its first byte, and the one after its last. */
export interface Joined {
  readonly file: Buffer;
  readonly places: Readonly<Record<string, readonly [start: number, end: number]>>;
}

/** Puts files behind one another, so that the game has to ask for one only. Any part of it can be used alone. */
export function joinFiles(files: Readonly<Record<string, Buffer>>): Joined {
  const places: Record<string, readonly [number, number]> = {};
  let end = 0;
  for (const [name, { length }] of Object.entries(files)) {
    places[name] = [end, end + length];
    end += length;
  }
  return { file: Buffer.concat(Object.values(files)), places };
}
