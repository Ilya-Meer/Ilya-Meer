// Decides which built files the service worker downloads on install, so the
// site can be read offline. Runs at build time, over the files in dist/.

/**
 * The kinds of file pages load. Nothing else is saved in advance: photos are
 * saved the first time they're viewed, to keep the first visit light, and
 * files no page uses (the feed, robots.txt, the curl business card) aren't
 * needed offline.
 */
const PAGE_OR_ASSET = /\.(?:html|css|js|woff2|svg|ico|webmanifest)$/;

/** The worker itself is a .js file, but caching it would stop it updating. */
const WORKER = 'sw.js';

/** The URL a browser requests for a file in dist/: folders' index.html files are served at the folder. */
export function urlForFile(path: string): string {
  if (path === 'index.html') return '/';
  if (path.endsWith('/index.html'))
    return `/${path.slice(0, -'index.html'.length)}`;
  return `/${path}`;
}

export interface Precache {
  /** URLs to save, sorted so the same site always gives the same list. */
  urls: string[];
  /** Files left out for being over the size limit: worth a look in the build log. */
  skipped: string[];
  totalBytes: number;
}

/** Which of the built files to save in advance. `path` is relative to dist/. */
export function selectPrecache(
  files: { path: string; size: number }[],
  maxBytes = 500_000
): Precache {
  const wanted = files.filter(
    ({ path }) => PAGE_OR_ASSET.test(path) && path !== WORKER
  );
  const fits = wanted.filter(({ size }) => size <= maxBytes);
  return {
    urls: fits.map(({ path }) => urlForFile(path)).sort(),
    skipped: wanted
      .filter(({ size }) => size > maxBytes)
      .map(({ path }) => path),
    totalBytes: fits.reduce((sum, { size }) => sum + size, 0),
  };
}
