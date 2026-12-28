/** The rate that the filters below are made for. */
export const RATE = 48_000;

/** A filter with two steps of memory, as in every textbook. */
const filter = (
  samples: ArrayLike<number>,
  [b0, b1, b2]: readonly [number, number, number],
  [a1, a2]: readonly [number, number],
): Float64Array => {
  const out = new Float64Array(samples.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let index = 0; index < samples.length; index += 1) {
    const x = samples[index] as number;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[index] = y;
  }
  return out;
};

const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);

const inDecibels = (power: number): number => -0.691 + 10 * Math.log10(power + 1e-12);

/** How much power there is in every stretch of a recording, as an ear would weigh it. */
const powers = (samples: Float32Array, seconds: number): readonly number[] => {
  // Ears hear high notes better than low ones. These are the two filters of ITU-R BS.1770.
  const bright = filter(samples, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]);
  const heard = filter(bright, [1, -2, 1], [-1.99004745483398, 0.99007225036621]);
  const length = seconds * RATE;
  const found: number[] = [];
  for (let start = 0; start + length <= heard.length; start += length / 4) {
    found.push(mean(Array.from(heard.subarray(start, start + length), (value) => value ** 2)));
  }
  return found;
};

/** How loud a piece of music is as a whole, in LUFS. Pauses do not count. */
export const loudnessOf = (samples: Float32Array): number => {
  const played = powers(samples, 0.4).filter((power) => inDecibels(power) > -70);
  const usual = inDecibels(mean(played));
  return inDecibels(mean(played.filter((power) => inDecibels(power) > usual - 10)));
};

/** How loud a sound is in its loudest tenth of a second, in LUFS. */
export const strikeOf = (samples: Float32Array): number => inDecibels(Math.max(...powers(samples, 0.1)));
