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

- `API_KEY` — Google Sheets API key used to read the tasting-notes spreadsheet at build time.
- `SHEET_ID` — ID of that spreadsheet.
- `UMAMI_WEBSITE_ID` — Umami website ID; analytics are only included in production deploys.
