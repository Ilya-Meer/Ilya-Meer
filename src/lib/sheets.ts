// Fetches the tasting-notes spreadsheet once per build. Any failure throws,
// which fails the build: a site with an empty or stale log is worse than none.

export const COFFEE_TAB = 'Coffee_Log';
export const TEA_TAB = 'Tea_Log';

export interface Logs {
  coffee: string[][];
  tea: string[][];
}

// Astro puts .env values on import.meta.env; a CI host's variables are on process.env.
const env = {
  sheetId: () => import.meta.env.SHEET_ID || process.env.SHEET_ID,
  apiKey: () => import.meta.env.API_KEY || process.env.API_KEY,
};

let logs: Promise<Logs> | undefined;

/** Both tabs' rows, without the header row. One request per build, however many pages ask. */
export function fetchLogs(): Promise<Logs> {
  logs ??= load();
  return logs;
}

async function load(): Promise<Logs> {
  const sheetId = env.sheetId();
  const apiKey = env.apiKey();
  if (!sheetId || !apiKey) throw new Error('Missing SHEET_ID or API_KEY');

  const params = new URLSearchParams([
    ['ranges', `${COFFEE_TAB}!A2:J`],
    ['ranges', `${TEA_TAB}!A2:K`],
    ['valueRenderOption', 'FORMATTED_VALUE'],
    ['key', apiKey],
  ]);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values:batchGet?${params}`;

  const response = await fetchWithRetry(url);
  if (response.status >= 300)
    throw new Error(`Sheets request failed: ${response.status}`);

  const { valueRanges } = JSON.parse(response.body) as {
    valueRanges: { values?: string[][] }[];
  };
  const [coffee, tea] = [COFFEE_TAB, TEA_TAB].map((tab, i) => {
    const rows = valueRanges[i]?.values ?? [];
    if (rows.length === 0) throw new Error(`Sheet tab ${tab} returned no rows`);
    return rows;
  });
  return { coffee, tea };
}

/** How long one request may take, reading the body included. Google usually answers in under a second. */
const TIMEOUT_MS = 30_000;

/** How long to wait before the one retry. */
const RETRY_DELAY_MS = 2000;

interface Fetched {
  status: number;
  body: string;
}

/** One request, abandoned if it takes longer than TIMEOUT_MS, so a hung connection fails the build instead of stalling it. */
async function request(url: string): Promise<Fetched> {
  const controller = new AbortController();
  const timer = setTimeout(
    () =>
      controller.abort(
        new Error(`Sheets request timed out after ${TIMEOUT_MS / 1000}s`)
      ),
    TIMEOUT_MS
  );
  try {
    const response = await fetch(url, { signal: controller.signal });
    return { status: response.status, body: await response.text() };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch, trying once more if Google has a brief outage: a network error, a
 * timeout or a 5xx status. A client error (bad key, missing sheet) won't fix
 * itself, so it isn't retried; neither is a second failure, which fails the build.
 */
async function fetchWithRetry(url: string): Promise<Fetched> {
  try {
    const fetched = await request(url);
    if (fetched.status < 500) return fetched;
  } catch {
    // A network error or a timeout: retry below.
  }
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return request(url);
}

export function display(value: string | undefined): string {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? '-/-' : trimmed;
}

/** True for rows with no content at all, e.g. a blank line in the sheet. */
export function isBlank(row: string[]): boolean {
  return row.every((cell) => !cell?.trim());
}

/**
 * Newest first. The sheet is in the order things were logged, so on equal
 * dates the later row is the newer one and comes first.
 */
export function newestFirst<T>(items: T[], dateOf: (item: T) => string): T[] {
  return items.toReversed().sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** "Sep 10, 2023" → "2023-09-10". Anything else is returned unchanged. */
export function coffeeDate(value: string): string {
  const match = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/.exec(value.trim());
  const month = match ? MONTHS.indexOf(match[1]) + 1 : 0;
  if (!match || month === 0) return value;
  return `${match[3]}-${String(month).padStart(2, '0')}-${match[2].padStart(2, '0')}`;
}
