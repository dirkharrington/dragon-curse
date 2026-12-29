import { spawn } from 'node:child_process';
import { once } from 'node:events';

/**
 * Every check but the journeys in the browser. Those in one row run side by side, and are
 * chosen so that they do not need more processors than most computers have. The last two
 * use all processors by themselves.
 */
const ROWS = [['assets'], ['lint', 'types', 'content:check', 'bundle'], ['docs:check'], ['test:all']] as const;

/** Runs a script of this project. Tells whether it went well, and shows what it said if it did not. */
async function run(script: string): Promise<boolean> {
  const from = performance.now();
  const child = spawn('npm', ['run', '--silent', script], { stdio: ['ignore', 'pipe', 'pipe'] });
  const said: Buffer[] = [];
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (part: Buffer) => said.push(part));
  }
  const [code] = (await once(child, 'close')) as [number | null];
  const isFine = code === 0;
  console.log(`${isFine ? 'Passed' : 'FAILED'}  ${script}  ${Math.round((performance.now() - from) / 1000)} s`);
  if (!isFine) {
    console.error(Buffer.concat(said).toString());
  }
  return isFine;
}

for (const row of ROWS) {
  const results = await Promise.all(row.map(run));
  if (results.includes(false)) {
    process.exitCode = 1;
    break;
  }
}
