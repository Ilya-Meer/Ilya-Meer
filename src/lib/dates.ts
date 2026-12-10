const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];

/** Post date, e.g. "31 jan 2026". Always UTC so the build machine's time zone can't shift it. */
export function formatPostDate(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** ISO calendar date, e.g. "2026-01-31", in UTC. */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
