import { playAll } from './build-journeys';
import { journeyTable, levelTable } from './docs/balance';
import type { Journey } from './play/journeys';

const journeys: Journey[] = [];

/** Tells how one game went, in one line. */
function hear(journey: Journey): void {
  journeys.push(journey);
  const chapters = journey.chapters.map(
    ({ level, defeats, seconds }, index) =>
      `chapter ${index + 1}: level ${level}, ${defeats} defeats, ${Math.round(seconds / 60)} minutes`,
  );
  console.log(`${journey.route}, ${journey.difficulty} ${journey.seed}: ${chapters.join(', ')}`);
}

const all = await Promise.allSettled(playAll(hear));
console.log(`\nOn Normal, in the middle:\n\n${journeyTable(journeys)}`);
console.log(`\nOn every level:\n\n${levelTable(journeys)}`);
for (const result of all) {
  if (result.status === 'rejected') {
    console.error(String(result.reason));
    process.exitCode = 1;
  }
}
