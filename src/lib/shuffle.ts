// Small helpers for the homepage wall's per-visit shuffle. `random` is
// injectable so tests can use a seeded sequence.

type Random = () => number;

/** A shuffled copy (Fisher–Yates). The input is left as it was. */
export function shuffle<T>(
  items: readonly T[],
  random: Random = Math.random
): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Up to `n` distinct items, chosen at random. */
export function sample<T>(
  items: readonly T[],
  n: number,
  random: Random = Math.random
): T[] {
  return shuffle(items, random).slice(0, n);
}

/**
 * `n` distinct indexes below `limit`, ascending. If `limit` is smaller than
 * `n`, the first `n` indexes: the items still go as near the top as they can.
 */
export function positions(
  limit: number,
  n: number,
  random: Random = Math.random
): number[] {
  const range = Array.from({ length: Math.max(limit, n) }, (_, i) => i);
  return sample(range, n, random).sort((a, b) => a - b);
}

/**
 * Insert `items` into `order` so that items[i] ends up at index at[i] of the
 * result. `at` must be ascending; indexes past the end append.
 */
export function placeAt<T>(
  order: readonly T[],
  items: readonly T[],
  at: readonly number[]
): T[] {
  const result = [...order];
  items.forEach((item, i) =>
    result.splice(Math.min(at[i], result.length), 0, item)
  );
  return result;
}
