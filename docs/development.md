# Development

## Requirements

Node 26 (see `.nvmrc`).

## Commands

- `npm run dev` — local development server.
- `npm run build` — production build into `dist/`.
- `npm run preview` — serve the built site locally.
- `npm test` — unit tests.
- `npm run check` — type and template checks.

## Environment variables

Set these in Netlify for all deploy contexts.

- `API_KEY` — Google Sheets API key used to read the tasting-notes spreadsheet at build time.
- `SHEET_ID` — ID of that spreadsheet.
- `UMAMI_WEBSITE_ID` — Umami website ID. The analytics script is only added when Netlify
  builds the production site (`CONTEXT=production`), never to deploy previews or local builds,
  whichever contexts the variable is set for.

## Tasting notes data

The tea and coffee pages and the homepage's notes are built from a Google Sheets
spreadsheet with two tabs, `Coffee_Log` and `Tea_Log` (first row: headers).
It's read once per build, using `API_KEY` and `SHEET_ID`; the spreadsheet must be
viewable by anyone with the link. Locally, put both in a `.env` file at the
repository root (it's git-ignored).

If the spreadsheet can't be read, or a tab comes back empty, the build fails
instead of publishing empty pages.

## Offline reading

Production builds include a service worker: after one visit, a reader can read
the whole site offline.

- `src/sw/sw-template.js` is the worker. After each build,
  `src/sw/integration.ts` copies it to `dist/sw.js`, filling in the list of
  files to save and a version: a hash of the worker and those files. The build
  log shows how much it saves: `sw.js: 52 files, 1436 KB precached, 0 skipped`.
- On the first visit it saves every page and the files pages load (styles,
  scripts, fonts, icons; see `src/sw/precache.ts`). Photos are saved the first
  time they're viewed. Files over 500 KB are skipped and named in the build log.
- Pages always come from the network when it's there; the saved copy is only
  used offline. Unsaved pages show the 404 page offline.
- Any change to the site changes the version, so `sw.js` changes. Returning
  readers' browsers install it, save the new files and delete the old ones.
  Readers who still have the old Gatsby site's worker get the same treatment:
  it lived at `/sw.js` too, and its caches are deleted.
- `src/scripts/register-sw.ts` registers it, in production builds only:
  `npm run dev` never installs a worker. Netlify serves `sw.js` with
  `Cache-Control: no-cache` so browsers always check for a new one.

To test it locally, run `npm run build && npm run preview` and open DevTools →
Application → Service workers. Stopping the preview server is a real offline
test.

### Removing it

If the worker ever needs to go, deleting it isn't enough: readers who already
have it keep using it. Replace it with one that removes itself:

1. Remove `serviceWorker()` from `integrations` in `astro.config.mjs`, and the
   `<script>` that registers it from `src/layouts/Base.astro`. Keeping the
   registration would install the replacement again on every visit.
2. Add this as `public/sw.js`:

   ```js
   // Deletes everything the old worker saved, removes it, and reloads open pages.
   self.addEventListener('install', () => self.skipWaiting());
   self.addEventListener('activate', (event) => {
     event.waitUntil(
       caches
         .keys()
         .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
         .then(() => self.registration.unregister())
         .then(() => self.clients.matchAll({ type: 'window' }))
         .then((clients) => clients.forEach((client) => client.navigate(client.url)))
     );
   });
   ```

3. Deploy, and leave it in place for a few months: readers only pick it up on
   their next visit.

---

Redesigned in 2026 with Claude ⚡
