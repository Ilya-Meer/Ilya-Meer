import { describe, expect, it } from 'vitest';
import type { CoffeeEntry } from '../src/lib/coffee';
import type { TeaEntry } from '../src/lib/tea';
import { buildWall } from '../src/lib/wall';

const tea = (
  notes: Partial<Pick<TeaEntry, 'inTheCup' | 'wetLeaf' | 'dryLeaf'>>
): TeaEntry => ({
  date: '2026-11-15',
  name: 'x',
  producer: '-/-',
  year: '-/-',
  origin: '-/-',
  purchaseLocation: '-/-',
  dryLeaf: '-/-',
  wetLeaf: '-/-',
  inTheCup: '-/-',
  notes: '-/-',
  ...notes,
});

const coffee = (tastingNotes: string) => ({ tastingNotes }) as CoffeeEntry;
const texts = (wall: { text: string }[]) => wall.map((note) => note.text);

describe('buildWall', () => {
  it('takes in the cup, then wet leaf, then dry leaf, split on slashes', () => {
    const wall = buildWall(
      [
        tea({
          inTheCup: 'Umami / Beef Stock',
          wetLeaf: '-/-',
          dryLeaf: 'Nerds Candy',
        }),
      ],
      []
    );
    expect(texts(wall)).toEqual(['umami', 'beef stock', 'Nerds candy']);
  });

  it('follows tea with coffee, lowercased', () => {
    const wall = buildWall([], [coffee('Lemongrass / Raspberry / Dark Honey')]);
    expect(texts(wall)).toEqual(['lemongrass', 'raspberry', 'dark honey']);
  });

  it('keeps the first of notes repeated across logs, ignoring case', () => {
    const wall = buildWall(
      [tea({ inTheCup: 'Raspberry' })],
      [coffee('raspberry / Plum')]
    );
    expect(texts(wall)).toEqual(['raspberry', 'plum']);
  });

  it('drops empty values and anything longer than five words', () => {
    const wall = buildWall(
      [
        tea({
          inTheCup: 'This was a really lovely and bright cup / Honey /  ',
        }),
      ],
      [coffee('-/-')]
    );
    expect(texts(wall)).toEqual(['honey']);
  });

  it('treats N/A as an empty cell', () => {
    expect(
      texts(
        buildWall([tea({ inTheCup: 'n/a' })], [coffee('N/A'), coffee('Plum')])
      )
    ).toEqual(['plum']);
  });

  it('only splits on a slash with spaces around it', () => {
    expect(texts(buildWall([], [coffee('Honey/Lemon / Plum')]))).toEqual([
      'honey/lemon',
      'plum',
    ]);
  });

  it('keeps brand names capitalised', () => {
    expect(
      texts(buildWall([], [coffee('RICOLA Lozenges / lotus biscuit')]))
    ).toEqual(['Ricola lozenges', 'Lotus biscuit']);
  });

  it('matches highlighted notes ignoring accents, keeping the sheet spelling', () => {
    expect(buildWall([], [coffee('Blue Curacao Liqueur')])).toEqual([
      { text: 'blue curacao liqueur', highlighted: true },
    ]);
  });

  it('highlights the hand-picked notes only', () => {
    const wall = buildWall([tea({ inTheCup: 'Umami / Beef Stock' })], []);
    expect(wall).toEqual([
      { text: 'umami', highlighted: false },
      { text: 'beef stock', highlighted: true },
    ]);
  });
});
