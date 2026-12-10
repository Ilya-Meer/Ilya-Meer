// Turns the worker template into dist/sw.js. Pure: the files come in as
// bytes and the code goes out as text, so integration.ts does all the I/O.
import { createHash } from 'node:crypto';
import { selectPrecache, urlForFile, type Precache } from './precache';

export interface BuiltFile {
  /** Relative to dist/, e.g. `about/index.html`. */
  path: string;
  bytes: Uint8Array;
}

export interface Worker {
  code: string;
  version: string;
  precache: Precache;
}

/** Replaces the one `placeholder` in `template`, refusing if there isn't exactly one. */
function fill(template: string, placeholder: string, value: string): string {
  const parts = template.split(placeholder);
  if (parts.length !== 2) {
    throw new Error(
      `sw-template.js must contain ${placeholder} exactly once, found ${parts.length - 1}`
    );
  }
  return parts.join(value);
}

/**
 * The version names the cache (`site-<version>`). It changes when the worker
 * or anything it saves changes, so a new deploy gets a fresh cache and the
 * activate handler clears out the old one.
 */
function versionOf(
  template: string,
  urls: string[],
  files: BuiltFile[]
): string {
  const byUrl = new Map(
    files.map((file) => [urlForFile(file.path), file.bytes])
  );
  const hash = createHash('sha256').update(template);
  for (const url of urls) {
    hash.update(`\0${url}\0`).update(byUrl.get(url)!);
  }
  return hash.digest('hex').slice(0, 12);
}

export function buildWorker(template: string, files: BuiltFile[]): Worker {
  const precache = selectPrecache(
    files.map(({ path, bytes }) => ({ path, size: bytes.byteLength }))
  );
  const version = versionOf(template, precache.urls, files);
  const code = fill(
    fill(template, '__VERSION__', version),
    '__PRECACHE__',
    JSON.stringify(precache.urls)
  );
  return { code, version, precache };
}
