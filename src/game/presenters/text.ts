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
