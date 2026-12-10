import { describe, expect, it } from 'vitest';
import { buildWorker } from '../src/sw/build';

const TEMPLATE =
  "const VERSION = '__VERSION__';\nconst PRECACHE = __PRECACHE__;\n";
const bytes = (text: string) => new TextEncoder().encode(text);

const site = (about = '<h1>About</h1>') => [
  { path: 'index.html', bytes: bytes('<h1>Home</h1>') },
  { path: 'about/index.html', bytes: bytes(about) },
  { path: '_astro/site.abc123.css', bytes: bytes('body{}') },
  { path: '_astro/photo.def456.jpg', bytes: bytes('jpeg') },
];

describe('buildWorker', () => {
  it('fills in the version and the list of URLs to save', () => {
    const { code, version } = buildWorker(TEMPLATE, site());
    expect(code).toBe(
      `const VERSION = '${version}';\n` +
        'const PRECACHE = ["/","/_astro/site.abc123.css","/about/"];\n'
    );
  });

  it('reports what it saved and what it left out', () => {
    const { precache } = buildWorker(TEMPLATE, site());
    expect(precache.urls).toEqual(['/', '/_astro/site.abc123.css', '/about/']);
    expect(precache.totalBytes).toBe(13 + 14 + 6);
  });

  it('makes the version 12 hex characters', () => {
    expect(buildWorker(TEMPLATE, site()).version).toMatch(/^[0-9a-f]{12}$/);
  });

  it('gives the same version for the same site, whatever order the files come in', () => {
    const files = site();
    expect(buildWorker(TEMPLATE, [...files].reverse()).version).toBe(
      buildWorker(TEMPLATE, files).version
    );
  });

  it('changes the version when a saved file changes', () => {
    expect(buildWorker(TEMPLATE, site('<h1>About me</h1>')).version).not.toBe(
      buildWorker(TEMPLATE, site()).version
    );
  });

  it('changes the version when the worker itself changes', () => {
    expect(buildWorker(`// v2\n${TEMPLATE}`, site()).version).not.toBe(
      buildWorker(TEMPLATE, site()).version
    );
  });

  it("keeps the version when only a file it doesn't save changes", () => {
    const files = site();
    const newPhoto = files.map((file) =>
      file.path.endsWith('.jpg')
        ? { ...file, bytes: bytes('other jpeg') }
        : file
    );
    expect(buildWorker(TEMPLATE, newPhoto).version).toBe(
      buildWorker(TEMPLATE, files).version
    );
  });

  it('refuses a template where a placeholder is missing or repeated', () => {
    expect(() => buildWorker('const PRECACHE = __PRECACHE__;', site())).toThrow(
      /__VERSION__/
    );
    expect(() =>
      buildWorker(`${TEMPLATE}const AGAIN = __PRECACHE__;`, site())
    ).toThrow(/__PRECACHE__/);
  });
});
