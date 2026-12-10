import { describe, expect, it } from 'vitest';
import { distPathFor, missingUrls } from '../scripts/urls.mjs';

describe('distPathFor', () => {
  it('maps the root to index.html', () => {
    expect(distPathFor('/')).toBe('index.html');
  });

  it('maps a directory URL to its index.html', () => {
    expect(distPathFor('/carrier/')).toBe('carrier/index.html');
  });

  it('maps a file URL to the file itself', () => {
    expect(distPathFor('/robots.txt')).toBe('robots.txt');
  });
});

describe('missingUrls', () => {
  it('returns the URLs whose output file does not exist, in order', () => {
    expect(
      missingUrls(['/', '/a/', '/b.txt'], (p: string) => p === 'index.html')
    ).toEqual(['/a/', '/b.txt']);
  });
});
