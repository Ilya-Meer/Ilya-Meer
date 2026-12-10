import { describe, expect, it } from 'vitest';
import { LINE_PRESETS, linePath, lineSvg, noise } from '../src/lib/line';

const points = (d: string) =>
  [...d.matchAll(/[ML](\d+) (-?[\d.]+)/g)].map((m) => ({
    x: Number(m[1]),
    y: m[2],
  }));

describe('noise', () => {
  it('is deterministic', () => {
    expect(noise(1.5)).toBe(noise(1.5));
  });

  it('varies with its input', () => {
    expect(noise(1.5)).not.toBe(noise(2.7));
  });
});

describe('linePath', () => {
  it('starts with a move and samples every 4 units across 1000', () => {
    const d = linePath({ t: 0, height: 80, frequency: 6, amplitude: 46 });
    expect(d.startsWith('M0 ')).toBe(true);
    expect(points(d)).toHaveLength(251);
  });

  it('flattens to the centre line past the fade point', () => {
    const d = linePath({ t: 0, ...LINE_PRESETS.notFound });
    const flat = points(d).filter((p) => p.x > 550);
    expect(flat.length).toBeGreaterThan(0);
    expect(flat.every((p) => p.y === '40.0')).toBe(true);
  });

  it('changes over time', () => {
    const at = (t: number) => linePath({ t, ...LINE_PRESETS.home });
    expect(at(0)).not.toBe(at(1));
  });
});

describe('lineSvg', () => {
  it('renders an aria-hidden svg at the preset height', () => {
    const svg = lineSvg('post');
    expect(svg).toContain('viewBox="0 0 1000 70"');
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toContain('data-preset="post"');
    expect(svg).toContain('class="line"');
  });

  it('sets the rendered height to the preset height', () => {
    expect(lineSvg('post')).toContain('height="70"');
    expect(lineSvg('home')).toContain('height="80"');
  });
});
