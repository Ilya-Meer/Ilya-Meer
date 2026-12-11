import { describe, expect, it } from 'vitest';
import { coffeeHeading, parseCoffee, parseCoffeeRow } from '../src/lib/coffee';
import { coffeeDate, display } from '../src/lib/sheets';

const elParaiso = [
  'El Paraiso Decaf',
  'Hatch',
  'Producer: Diego Samuel Bermudez Tapia\nFarm: Finca El Paraiso\nOrigin: Cauca, Colombia',
  '1930',
  'Castillo',
  'Anaerobic Washed / EA Decaf',
  'Lemongrass / Raspberry / Dark Honey',
  '',
  'Slothee Coffee pop-up at O5 Tea Bar',
  'Sep 10, 2023',
];

describe('display', () => {
  it('shows -/- for empty, whitespace-only or missing values', () => {
    expect(display('')).toBe('-/-');
    expect(display('  ')).toBe('-/-');
    expect(display(undefined)).toBe('-/-');
  });

  it('trims real values', () => {
    expect(display(' Hatch ')).toBe('Hatch');
  });
});

describe('coffeeDate', () => {
  it('converts the sheet format to ISO', () => {
    expect(coffeeDate('Sep 10, 2023')).toBe('2023-09-10');
    expect(coffeeDate('Oct 4, 2023')).toBe('2023-10-04');
  });

  it('leaves anything else unchanged', () => {
    expect(coffeeDate('sometime')).toBe('sometime');
  });
});

describe('parseCoffeeRow', () => {
  it('splits the origin cell and formats the fields', () => {
    expect(parseCoffeeRow(elParaiso)).toEqual({
      name: 'El Paraiso Decaf',
      roaster: 'Hatch',
      producer: 'Diego Samuel Bermudez Tapia',
      farm: 'Finca El Paraiso',
      origin: 'Cauca, Colombia',
      elevation: '1930masl',
      varietal: 'Castillo',
      process: 'Anaerobic Washed / EA Decaf',
      tastingNotes: 'Lemongrass / Raspberry / Dark Honey',
      notes: '-/-',
      purchaseLocation: 'Slothee Coffee pop-up at O5 Tea Bar',
      date: '2023-09-10',
    });
  });

  it('copes with a short row', () => {
    const entry = parseCoffeeRow(['X', 'Y', 'Origin: Guji, Uraga Ethiopia']);
    expect(entry.producer).toBe('-/-');
    expect(entry.farm).toBe('-/-');
    expect(entry.origin).toBe('Guji, Uraga Ethiopia');
    expect(entry.elevation).toBe('-/-');
    expect(entry.date).toBe('-/-');
  });

  it('splits each origin line on its first colon only', () => {
    expect(parseCoffeeRow(['X', 'Y', 'Origin: A: B']).origin).toBe('A: B');
  });

  it('keeps an elevation range', () => {
    expect(parseCoffeeRow(['X', 'Y', '', '1300-1650']).elevation).toBe(
      '1300-1650masl'
    );
  });
});

describe('parseCoffee', () => {
  const row = (name: string, date: string) => [
    name,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    date,
  ];

  it('puts the newest first, later rows first on the same date, and skips blank rows', () => {
    const entries = parseCoffee([
      row('a', 'Sep 10, 2023'),
      row('b', 'Oct 4, 2023'),
      [],
      ['', ' '],
      row('c', 'Sep 10, 2023'),
    ]);
    expect(entries.map((e) => e.name)).toEqual(['b', 'c', 'a']);
  });
});

describe('coffeeHeading', () => {
  const entry = (name: string, roaster: string, origin: string) => ({
    ...parseCoffeeRow(elParaiso),
    name,
    roaster,
    origin,
  });

  it('is the name when the coffee has one', () => {
    expect(
      coffeeHeading(entry('Opera', 'Moving Coffee', 'Sidama, Ethiopia'))
    ).toBe('Opera');
  });

  it('falls back to roaster · origin for an unnamed coffee', () => {
    expect(coffeeHeading(entry('-/-', 'SEY', 'Keramo, Sidama, Ethiopia'))).toBe(
      'SEY · Keramo, Sidama, Ethiopia'
    );
  });

  it('leaves out whichever of roaster and origin is missing', () => {
    expect(coffeeHeading(entry('-/-', '-/-', 'Huila, Colombia'))).toBe(
      'Huila, Colombia'
    );
    expect(coffeeHeading(entry('-/-', 'SEY', '-/-'))).toBe('SEY');
  });

  it('is -/- when there is nothing to go on, as for an unnamed tea', () => {
    expect(coffeeHeading(entry('-/-', '-/-', '-/-'))).toBe('-/-');
  });
});
