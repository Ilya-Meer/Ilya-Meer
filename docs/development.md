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

---

Redesigned in 2026 with Claude ⚡
