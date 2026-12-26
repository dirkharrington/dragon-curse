import { dirname, join, normalize } from 'node:path';

const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g;
const HEADING = /^#{1,6}\s+(.+)$/gm;
const NAMED = /<a id="([^"]+)">/g;
const CODE = /```[^]*?```|`[^`\n]*`/g;

/** The name GitHub gives to a heading, so that it can be linked to. */
const anchorOf = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replaceAll(' ', '-');

/**
 * Looks for links that lead nowhere, among the pages given by path. Links to
 * other websites are not followed.
 */
export function findBrokenLinks(
  pages: ReadonlyMap<string, string>,
  exists: (path: string) => boolean,
): readonly string[] {
  const broken: string[] = [];
  for (const [path, text] of pages) {
    for (const [, target = ''] of text.replace(CODE, '').matchAll(LINK)) {
      if (/^[a-z]+:/.test(target)) {
        continue;
      }
      const [file = '', anchor] = target.split('#');
      const goal = file === '' ? path : normalize(join(dirname(path), file));
      if (!pages.has(goal) && !exists(goal)) {
        broken.push(`${path}: ${target} does not exist`);
      } else if (anchor !== undefined) {
        const goalText = pages.get(goal) ?? '';
        const anchors = [
          ...[...goalText.matchAll(HEADING)].map(([, title]) => anchorOf(title as string)),
          ...[...goalText.matchAll(NAMED)].map(([, name]) => name),
        ];
        if (!anchors.includes(anchor)) {
          broken.push(`${path}: ${target} has no such heading`);
        }
      }
    }
  }
  return broken;
}
