import { artFacts } from './art/facts';
import { buildContent } from './content/build';
import { findProblems } from './content/validate';

const content = buildContent();
const problems = findProblems(content, artFacts());

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s) in the content`);
  process.exitCode = 1;
} else {
  const count = (table: object): number => Object.keys(table).length;
  console.log(`Content is sound: ${count(content.maps)} maps, ${count(content.scripts)} scripts`);
}
