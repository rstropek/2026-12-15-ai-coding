/** Returns an integer from 0 up to, but not including, the given limit. */
export type Random = (limit: number) => number;

const RANGE = 2 ** 32;

/** Unbiased: numbers from the incomplete last block are drawn again. */
export const secureRandom: Random = (limit) => {
  const usable = RANGE - (RANGE % limit);
  const buffer = new Uint32Array(1);
  for (;;) {
    const [value = 0] = crypto.getRandomValues(buffer);
    if (value < usable) return value % limit;
  }
};
