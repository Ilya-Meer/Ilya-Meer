import { coffeeDate, display, isBlank, newestFirst } from './sheets';

export interface CoffeeEntry {
  name: string;
  roaster: string;
  producer: string;
  farm: string;
  origin: string;
  elevation: string;
  varietal: string;
  process: string;
  tastingNotes: string;
  notes: string;
  purchaseLocation: string;
  /** ISO date, e.g. 2023-09-10. */
  date: string;
}

/**
 * The origin cell holds up to three lines: "Producer: …", "Farm: …", "Origin: …".
 * Each line splits on its first colon, so values may contain colons.
 */
function splitOrigin(cell: string | undefined): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of (cell ?? '').split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    fields[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1);
  }
  return fields;
}

/** One sheet row. Columns: name, roaster, origin, elevation, varietal, process, tasting notes, other notes, purchase location, date first consumed. */
export function parseCoffeeRow(row: string[]): CoffeeEntry {
  const [
    name,
    roaster,
    originCell,
    elevation,
    varietal,
    process,
    tastingNotes,
    otherNotes,
    purchaseLocation,
    date,
  ] = row;
  const origin = splitOrigin(originCell);
  return {
    name: display(name),
    roaster: display(roaster),
    producer: display(origin.producer),
    farm: display(origin.farm),
    origin: display(origin.origin),
    elevation: elevation?.trim() ? `${elevation.trim()}masl` : '-/-',
    varietal: display(varietal),
    process: display(process),
    tastingNotes: display(tastingNotes),
    notes: display(otherNotes),
    purchaseLocation: display(purchaseLocation),
    date: display(date && coffeeDate(date)),
  };
}

/** All entries, newest first. */
export function parseCoffee(rows: string[][]): CoffeeEntry[] {
  const entries = rows.filter((row) => !isBlank(row)).map(parseCoffeeRow);
  return newestFirst(entries, (entry) => entry.date);
}

/**
 * The entry's heading: its name or, for the many coffees sold unnamed, "roaster · origin",
 * the way roasters label a coffee by where it's from. Missing parts are left out.
 */
export function coffeeHeading(entry: CoffeeEntry): string {
  if (entry.name !== '-/-') return entry.name;
  const parts = [entry.roaster, entry.origin].filter((part) => part !== '-/-');
  return parts.length ? parts.join(' · ') : '-/-';
}
