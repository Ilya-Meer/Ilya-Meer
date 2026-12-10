// Fails the build if any URL served by the previous version of the site
// has no corresponding file in dist/.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { missingUrls } from './urls.mjs';

const listFile = new URL('./legacy-urls.txt', import.meta.url);
const urls = readFileSync(listFile, 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean);
const missing = missingUrls(urls, (path) => existsSync(join('dist', path)));

if (missing.length > 0) {
  console.error(`Missing ${missing.length} of ${urls.length} legacy URLs:`);
  for (const url of missing) console.error(`  ${url}`);
  process.exit(1);
}

console.log(`All ${urls.length} legacy URLs present.`);
