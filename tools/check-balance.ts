import { weighElsewhere } from './build-balance';
import { buildContent } from './content/build';
import { balancePage } from './docs/balance';
import { complaints } from './play/trials';

const content = buildContent();
const balance = await weighElsewhere();
const lines = balancePage(content, balance, []).split('\n');
console.log(lines.filter((line) => /^(#|\|)/.test(line)).join('\n'));

const problems = complaints(balance);
if (problems.length > 0) {
  console.error(`\nOut of balance:\n${problems.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('\nEvery fight meets its target. "npm run docs:build" puts the numbers into the docs.');
}
