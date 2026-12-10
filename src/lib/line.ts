// The signature line: a single path drawn from layered 1D noise.

const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** Smooth, deterministic 1D noise, roughly in [-1, 1]. */
export function noise(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * f * (f * (f * 6 - 15) + 10);
  return hash(i) * f * (1 - u) + hash(i + 1) * (f - 1) * u;
}

export interface LineOptions {
  /** Time offset; advancing it makes the line drift. */
  t: number;
  /** Height of the viewBox. The line is centred vertically. */
  height: number;
  /** How many noise periods fit across the width. */
  frequency: number;
  /** Vertical scale of the noise. */
  amplitude: number;
  /** If set, the line flattens out by this fraction of the width. */
  fade?: number;
}

const WIDTH = 1000;
const STEP = 4;

/** SVG path data for the line over a 1000-unit-wide viewBox. */
export function linePath({
  t,
  height,
  frequency,
  amplitude,
  fade,
}: LineOptions): string {
  const parts: string[] = [];
  for (let x = 0; x <= WIDTH; x += STEP) {
    const p = (x / WIDTH) * frequency + t;
    const v = noise(p) + 0.5 * noise(p * 2.1 + 17) + 0.25 * noise(p * 4.3 + 41);
    const f = fade === undefined ? 1 : Math.max(0, 1 - x / WIDTH / fade);
    const y = height / 2 + v * amplitude * f * f;
    parts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

export const LINE_PRESETS = {
  home: { height: 80, frequency: 6, amplitude: 46 },
  post: { height: 70, frequency: 5, amplitude: 40 },
  notFound: { height: 80, frequency: 6, amplitude: 46, fade: 0.55 },
} satisfies Record<string, Omit<LineOptions, 't'>>;

export type LinePreset = keyof typeof LINE_PRESETS;

/** The line as SVG markup, drawn at t = 0 so it shows before any script runs. */
export function lineSvg(preset: LinePreset): string {
  const options = LINE_PRESETS[preset];
  const d = linePath({ t: 0, ...options });
  return (
    `<svg class="line" data-preset="${preset}" aria-hidden="true" ` +
    `width="100%" height="${options.height}" ` +
    `viewBox="0 0 ${WIDTH} ${options.height}" preserveAspectRatio="none">` +
    `<path d="${d}" fill="none" stroke="var(--magenta)" stroke-width="1.5" ` +
    `vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>` +
    `</svg>`
  );
}
