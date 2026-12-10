import type { CoffeeEntry } from './coffee';
import type { TeaEntry } from './tea';

/** Words kept capitalised on the wall. */
export const BRAND_NAMES = ['Nerds', 'Ricola', 'Lotus'];

/**
 * Hand-picked notes. Each visit, the wall's script highlights three of them in
 * magenta at random. Matched ignoring case and accents.
 */
export const HIGHLIGHTED = [
  'Nerds candy',
  'beef stock',
  'sauna rocks',
  'rainforest air',
  'Ricola lozenges',
  'saltine crackers',
  'swimming pool',
  'sun-warmed rocks',
  'black currant mojito',
  'blue curaçao liqueur',
  'cotton candy',
];

export interface WallNote {
  text: string;
  highlighted: boolean;
}

const MAX_WORDS = 5;
const brands = new Map(BRAND_NAMES.map((name) => [name.toLowerCase(), name]));
/** Comparison key: lowercase, without accents (the sheet may write "curacao" for "curaçao"). */
const key = (note: string) =>
  note
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
const highlighted = new Set(HIGHLIGHTED.map(key));

/** Lowercase, except brand names, which keep their own capitalisation. */
function normalise(note: string): string {
  return note
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word) => brands.get(word) ?? word)
    .join(' ');
}

/** Cell values that mean "nothing here": the page's placeholder and the sheet's N/A. */
const EMPTY = new Set(['-/-', 'n/a']);

/** Notes are separated by " / "; a slash without spaces (as in N/A) isn't a separator. */
function notesIn(cell: string): string[] {
  return EMPTY.has(cell.trim().toLowerCase())
    ? []
    : cell.split(/\s+\/\s+/).map(normalise);
}

/**
 * Every tasting note from both logs, for the homepage: tea first (in the cup,
 * wet leaf, dry leaf, newest session first), then coffee. Entries are already
 * newest first. Drops blanks and sentences, and repeats after the first.
 */
export function buildWall(tea: TeaEntry[], coffee: CoffeeEntry[]): WallNote[] {
  const cells = [
    ...tea.flatMap((entry) => [entry.inTheCup, entry.wetLeaf, entry.dryLeaf]),
    ...coffee.map((entry) => entry.tastingNotes),
  ];
  const seen = new Set<string>();
  const wall: WallNote[] = [];
  for (const text of cells.flatMap(notesIn)) {
    const k = key(text);
    if (text === '' || text.split(' ').length > MAX_WORDS || seen.has(k))
      continue;
    seen.add(k);
    wall.push({ text, highlighted: highlighted.has(k) });
  }
  return wall;
}
