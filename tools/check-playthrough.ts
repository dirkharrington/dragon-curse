import { buildContent } from './content/build';
import { Robot } from './play/robot';
import { follow, ROUTES } from './play/routes';

const SEEDS = Array.from({ length: 12 }, (_none, index) => index + 1);
const content = buildContent();

for (const route of ROUTES) {
  console.log(route.name);
  for (const seed of SEEDS) {
    try {
      const robot = new Robot(content, seed);
      follow(robot, route);
      const { steps, battles, defeats, rests, seconds } = robot.diary;
      console.log(
        `  seed ${seed}: level ${robot.level}, ${steps} steps, ${battles} battles, ` +
          `${defeats} defeats, ${rests} rests, about ${Math.round(seconds / 60)} minutes`,
      );
    } catch (error) {
      console.error(`  seed ${seed}: ${String(error)}`);
      process.exitCode = 1;
    }
  }
}
