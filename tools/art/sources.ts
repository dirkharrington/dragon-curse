import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Whatever a module imports from this project, or reads as a file that lies beside it. */
const LOCAL_FILE = /(?:\bfrom |\bnew URL\()'(\.{1,2}\/[^']+)'/g;

/** The file that an import means, which may leave out its ending. */
const fileOf = (importer: string, path: string): string =>
  join(dirname(importer), /\.\w+$/.test(path) ? path : `${path}.ts`);

/**
 * Every file that a module is made of: itself, and whatever it imports or reads from this
 * project, however far down. Whatever it makes stays the same as long as none of them changes.
 */
export function sourcesOf(entry: string): readonly string[] {
  const found = new Set([entry]);
  // The loop goes on with whatever is added here.
  for (const file of found) {
    for (const [, path = ''] of readFileSync(file, 'utf8').matchAll(LOCAL_FILE)) {
      found.add(fileOf(file, path));
    }
  }
  return [...found].sort();
}

/** One word for the names and the content of some files. It is another one as soon as anything in them is. */
export function sumOf(files: readonly string[]): string {
  const sum = createHash('sha256');
  for (const file of files) {
    const content = readFileSync(file);
    sum.update(`${file} ${content.length}\n`).update(content);
  }
  return sum.digest('hex');
}
