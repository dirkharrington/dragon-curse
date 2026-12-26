/** Hands texts to the player and takes them back, outside of the game's own screen. */
export interface Transfer {
  /** Shows a text to copy. Is done when the player closes it. */
  show(text: string): Promise<void>;
  /** Asks for a text. Gives null when the player changes their mind. */
  ask(): Promise<string | null>;
}

/** What the box for copying and pasting says. */
export const TRANSFER_WORDS = {
  showTitle: 'Your saved game',
  showHelp: 'Copy this text and keep it somewhere safe. Import brings the game back, on any device.',
  copy: 'Copy',
  copied: 'Copied.',
  notCopied: 'This browser did not allow it. Select the text and copy it yourself.',
  close: 'Close',
  askTitle: 'Import a saved game',
  askHelp: 'Paste the text that Export gave you.',
  go: 'Import',
} as const;
