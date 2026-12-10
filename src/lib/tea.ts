import { display, isBlank, newestFirst } from './sheets';

export interface TeaEntry {
  /** ISO date, e.g. 2026-11-15. */
  date: string;
  name: string;
  producer: string;
  year: string;
  origin: string;
  purchaseLocation: string;
  dryLeaf: string;
  wetLeaf: string;
  inTheCup: string;
  notes: string;
}

/** One sheet row. The eleventh column, the source, isn't shown and is dropped. */
export function parseTeaRow(row: string[]): TeaEntry {
  const [
    date,
    name,
    producer,
    year,
    origin,
    purchaseLocation,
    dryLeaf,
    wetLeaf,
    inTheCup,
    notes,
  ] = row;
  return {
    date: display(date),
    name: display(name),
    producer: display(producer),
    year: display(year),
    origin: display(origin),
    purchaseLocation: display(purchaseLocation),
    dryLeaf: display(dryLeaf),
    wetLeaf: display(wetLeaf),
    inTheCup: display(inTheCup),
    notes: display(notes),
  };
}

/** All sessions, newest first. */
export function parseTea(rows: string[][]): TeaEntry[] {
  const entries = rows.filter((row) => !isBlank(row)).map(parseTeaRow);
  return newestFirst(entries, (entry) => entry.date);
}
