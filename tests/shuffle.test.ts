import { describe, expect, it } from 'vitest';
import { placeAt, positions, sample, shuffle } from '../src/lib/shuffle';

/** A seeded random number generator, so the tests are repeatable. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

describe('shuffle', () => {
  it('returns every item exactly once', () => {
    expect(shuffle(letters, seeded(1)).toSorted()).toEqual(letters);
  });

  it('changes the order and leaves the input alone', () => {
    const input = [...letters];
    expect(shuffle(input, seeded(1))).not.toEqual(letters);
    expect(input).toEqual(letters);
  });

  it('gives different orders for different random sequences', () => {
    expect(shuffle(letters, seeded(1))).not.toEqual(
      shuffle(letters, seeded(2))
    );
  });
});

describe('sample', () => {
  it('picks n distinct items', () => {
    const picked = sample(letters, 3, seeded(3));
    expect(new Set(picked).size).toBe(3);
    expect(picked.every((item) => letters.includes(item))).toBe(true);
  });

  it('returns everything when asked for more than there is', () => {
    expect(sample(['a', 'b'], 3, seeded(3)).toSorted()).toEqual(['a', 'b']);
  });
});

describe('positions', () => {
  it('picks n distinct indexes below the limit, ascending', () => {
    const picked = positions(20, 3, seeded(4));
    expect(picked).toHaveLength(3);
    expect(new Set(picked).size).toBe(3);
    expect(picked).toEqual(picked.toSorted((x, y) => x - y));
    expect(picked.every((i) => i >= 0 && i < 20)).toBe(true);
  });

  it('uses the first n slots when the limit is smaller than n', () => {
    expect(positions(1, 3, seeded(4))).toEqual([0, 1, 2]);
  });
});

describe('placeAt', () => {
  it('puts each item at its final index, keeping the rest in order', () => {
    expect(placeAt(['a', 'b', 'c', 'd'], ['X', 'Y'], [0, 3])).toEqual([
      'X',
      'a',
      'b',
      'Y',
      'c',
      'd',
    ]);
  });

  it('appends items whose index is past the end', () => {
    expect(placeAt(['a'], ['X', 'Y'], [1, 5])).toEqual(['a', 'X', 'Y']);
  });
});
