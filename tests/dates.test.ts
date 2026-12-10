import { describe, expect, it } from 'vitest';
import { formatPostDate, isoDate } from '../src/lib/dates';

describe('formatPostDate', () => {
  it('formats as day, lowercase short month, year', () => {
    expect(formatPostDate(new Date('2026-01-31T13:21:11.639Z'))).toBe(
      '31 jan 2026'
    );
  });

  it('uses "sep" for September', () => {
    expect(formatPostDate(new Date('2019-09-24T06:50:50.513Z'))).toBe(
      '24 sep 2019'
    );
  });

  it('uses the UTC date and no leading zero', () => {
    expect(formatPostDate(new Date('2020-01-01T03:00:00Z'))).toBe('1 jan 2020');
  });
});

describe('isoDate', () => {
  it('formats the UTC date as YYYY-MM-DD', () => {
    expect(isoDate(new Date('2020-01-01T03:00:00Z'))).toBe('2020-01-01');
  });
});
