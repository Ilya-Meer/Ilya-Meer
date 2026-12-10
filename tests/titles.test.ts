import { describe, expect, it } from 'vitest';
import { plainTitle, titleParts } from '../src/lib/titles';

describe('titleParts', () => {
  it('marks the underscored span as italic', () => {
    expect(titleParts('Reading _A Pattern Language_')).toEqual([
      { text: 'Reading ', em: false },
      { text: 'A Pattern Language', em: true },
    ]);
  });

  it('returns a single plain part when there are no underscores', () => {
    expect(titleParts('Carrier')).toEqual([{ text: 'Carrier', em: false }]);
  });
});

describe('plainTitle', () => {
  it('removes the underscores', () => {
    expect(plainTitle('Watching _The Matrix Resurrections_')).toBe(
      'Watching The Matrix Resurrections'
    );
  });
});
