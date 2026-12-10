import { describe, expect, it } from 'vitest';
import { parseTea, parseTeaRow } from '../src/lib/tea';
import fixture from './fixtures/tea.json';

describe('parseTeaRow', () => {
  it('maps the columns and drops the source', () => {
    const entry = parseTeaRow(fixture[0]);
    expect(entry.date).toBe('2026-11-15');
    expect(entry.name).toBe('Orientalism and the Generated Image');
    expect(entry.wetLeaf).toBe(
      'Strawberry Shortcake / Sweet Hay / Clove / Rose'
    );
    expect(entry.dryLeaf).toBe('-/-');
    expect(entry).not.toHaveProperty('source');
  });

  it('copes with a short row', () => {
    expect(parseTeaRow(['2026-11-13', 'Osmanthus Dancong']).notes).toBe('-/-');
  });
});

describe('parseTea', () => {
  it('puts the newest first and skips blank rows', () => {
    const entries = parseTea([
      ['2025-07-27', 'old'],
      [],
      ['2026-11-15', 'new'],
    ]);
    expect(entries.map((e) => e.name)).toEqual(['new', 'old']);
  });
});
