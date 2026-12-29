/** How far each letter of the font moves the pen. */
export type FontWidths = Readonly<Record<string, number>>;

/** The width of a line of text in pixels. */
export function measure(text: string, widths: FontWidths): number {
  return Array.from(text).reduce((sum, letter) => sum + (widths[letter] ?? 0), 0);
}

/** Breaks text into lines that fit. A word that is too long gets a line of its own. */
export function wrap(text: string, widths: FontWidths, maxWidth: number): readonly string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line === '' ? word : `${line} ${word}`;
    if (line !== '' && measure(longer, widths) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  return [...lines, line];
}

/** Splits lines into pages of a fixed height. */
export function paginate(lines: readonly string[], perPage: number): readonly (readonly string[])[] {
  return Array.from({ length: Math.ceil(lines.length / perPage) }, (_page, index) =>
    lines.slice(index * perPage, (index + 1) * perPage),
  );
}

/** Writes a list the way people say it: "a, b and c", or with another word before the last one. */
export const listed = (parts: readonly string[], word = 'and'): string =>
  parts.length < 2
    ? parts.join('')
    : `${parts.slice(0, -1).join(', ')} ${word} ${parts.at(-1) as string}`;

/** Begins a text with a large letter. */
export const capitalised = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Writes a list in short, "a, b +1", with as many words as fit and at least the first one. */
export function shortened(words: readonly string[], fits: (text: string) => boolean): string {
  const texts = words.map((_word, index) => {
    const left = words.length - index - 1;
    return `${words.slice(0, index + 1).join(', ')}${left === 0 ? '' : ` +${left}`}`;
  });
  return texts.findLast(fits) ?? texts[0] ?? '';
}
