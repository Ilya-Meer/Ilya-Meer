// After every build, writes dist/sw.js: the template with this build's
// version and list of files filled in. See build.ts for how.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { buildWorker } from './build';

const TEMPLATE = new URL('./sw-template.js', import.meta.url);

/** Every file under `dir`, at any depth, as absolute paths. */
async function filesIn(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const full = join(dir, entry.name);
      return entry.isDirectory() ? filesIn(full) : [full];
    })
  );
  return nested.flat();
}

export function serviceWorker(): AstroIntegration {
  return {
    name: 'service-worker',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await Promise.all(
          (await filesIn(root)).map(async (full) => ({
            path: relative(root, full),
            bytes: new Uint8Array(await readFile(full)),
          }))
        );

        const { code, precache } = buildWorker(
          await readFile(TEMPLATE, 'utf8'),
          files
        );
        await writeFile(new URL('sw.js', dir), code);

        const kb = Math.round(precache.totalBytes / 1024);
        logger.info(
          `sw.js: ${precache.urls.length} files, ${kb} KB precached, ${precache.skipped.length} skipped`
        );
        for (const path of precache.skipped)
          logger.warn(`not precached, too large: ${path}`);
      },
    },
  };
}
