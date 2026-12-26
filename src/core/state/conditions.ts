/** A requirement on one story flag. */
export interface Condition {
  readonly flag: string;
  /** Whether the flag has to be set, or has to be missing. */
  readonly isSet: boolean;
}

/** The story flags that are set. A flag that is missing is not set. */
export type Flags = Readonly<Record<string, true>>;

/** Whether every condition holds. An empty list always does. */
export function meets(flags: Flags, conditions: readonly Condition[]): boolean {
  return conditions.every(({ flag, isSet }) => (flags[flag] === true) === isSet);
}

/** The flags with one of them set or cleared. */
export function withFlag(flags: Flags, flag: string, isSet: boolean): Flags {
  const { [flag]: _previous, ...rest } = flags;
  return isSet ? { ...rest, [flag]: true } : rest;
}
