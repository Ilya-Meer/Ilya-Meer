// Decides which built files the service worker downloads on install, so the
// site can be read offline. Runs at build time, over the files in dist/.

/** Never saved in advance: the worker itself, source maps and the feed (readers fetch it directly). */
const NEVER = /^(?:sw\.js|rss\.xml)$|\.map$/;

/** Photos are saved the first time they're viewed instead, to keep the first visit light. */
const PHOTO = /\.(?:avif|gif|jpe?g|png|webp)$/i;

/** The URL a browser requests for a file in dist/: folders' index.html files are served at the folder. */
export function urlForFile(path: string): string {
  if (path === 'index.html') return '/';
  if (path.endsWith('/index.html')) return `/${path.slice(0, -'index.html'.length)}`;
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
export function selectPrecache(files: { path: string; size: number }[], maxBytes = 500_000): Precache {
  const wanted = files.filter(({ path }) => !NEVER.test(path) && !PHOTO.test(path));
  const fits = wanted.filter(({ size }) => size <= maxBytes);
  return {
    urls: fits.map(({ path }) => urlForFile(path)).sort(),
    skipped: wanted.filter(({ size }) => size > maxBytes).map(({ path }) => path),
    totalBytes: fits.reduce((sum, { size }) => sum + size, 0),
  };
}
