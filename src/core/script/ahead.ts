import { meets, type Flags } from '../state/conditions';
import type { Instruction, Script } from './instructions';

/**
 * What a script can come to as things are now, whatever the party answers and whether it
 * can pay or not. Flags that the script itself sets on the way do not count yet.
 */
export function stepsAhead(script: Script, flags: Flags): ReadonlySet<Instruction['op']> {
  const lines = new Set<number>();
  const ways = [0];
  for (let line = ways.pop(); line !== undefined; line = ways.pop()) {
    const step = script[line];
    if (step === undefined || lines.has(line)) {
      continue;
    }
    lines.add(line);
    switch (step.op) {
      case 'jump':
        ways.push(step.target);
        break;
      case 'unless':
        ways.push(meets(flags, step.when) ? line + 1 : step.target);
        break;
      case 'ask':
        ways.push(...step.options.filter(({ when = [] }) => meets(flags, when)).map(({ target }) => target));
        break;
      case 'take':
      case 'pay':
        ways.push(line + 1, step.target);
        break;
      default:
        ways.push(line + 1);
    }
  }
  return new Set([...lines].map((line) => (script[line] as Instruction).op));
}
