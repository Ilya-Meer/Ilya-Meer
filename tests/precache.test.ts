import { describe, expect, it } from 'vitest';
import { selectPrecache, urlForFile } from '../src/sw/precache';

describe('urlForFile', () => {
  it('maps index.html files to their folder URL', () => {
    expect(urlForFile('index.html')).toBe('/');
    expect(urlForFile('writing/index.html')).toBe('/writing/');
  });

  it('maps every other file to its own path', () => {
    expect(urlForFile('404.html')).toBe('/404.html');
    expect(urlForFile('_astro/x.css')).toBe('/_astro/x.css');
    expect(urlForFile('business_card')).toBe('/business_card');
  });
});

describe('selectPrecache', () => {
  const file = (path: string, size = 10) => ({ path, size });

  it('saves pages and assets, in a stable order', () => {
    const result = selectPrecache([file('writing/index.html'), file('_astro/a.css'), file('index.html')]);
    expect(result.urls).toEqual(['/', '/_astro/a.css', '/writing/']);
    expect(result.totalBytes).toBe(30);
  });

  it('leaves out the worker itself, source maps and the feed', () => {
    const result = selectPrecache([file('sw.js'), file('_astro/a.js.map'), file('rss.xml'), file('index.html')]);
    expect(result.urls).toEqual(['/']);
  });

  it('leaves out photos, which are saved once viewed', () => {
    const photos = ['_astro/a.webp', '_astro/b.jpg', '_astro/c.JPEG', 'icons/icon-512.png', '_astro/d.gif', '_astro/e.avif'];
    const result = selectPrecache([...photos.map((p) => file(p)), file('favicon.ico'), file('index.html')]);
    expect(result.urls).toEqual(['/', '/favicon.ico']);
  });

  it('skips files over the size limit and reports them', () => {
    const result = selectPrecache([file('big.html', 600_000), file('index.html')]);
    expect(result).toEqual({ urls: ['/'], skipped: ['big.html'], totalBytes: 10 });
  });
});
