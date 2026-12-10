// Animates every signature line on the page. The first frame is already in the
// HTML (drawn at build time); this only moves it. Does nothing under reduced
// motion, and does no work while no line is on screen. Browsers pause
// requestAnimationFrame in hidden tabs, so that case needs no extra code.
import { LINE_PRESETS, linePath, type LinePreset } from '../lib/line';

/** How fast the line drifts: noise units per second. */
const SPEED = 0.1;
/** Longest step between frames, so a long pause doesn't make the line jump. */
const MAX_STEP = 0.1;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Set<SVGPathElement>();
const presets = new Map<SVGPathElement, LinePreset>();

let t = 0;
let frame = 0;
let last = 0;

function tick(now: number) {
  const step = last ? Math.min((now - last) / 1000, MAX_STEP) : 0;
  last = now;
  t += step * SPEED;
  for (const path of visible) {
    path.setAttribute(
      'd',
      linePath({ t, ...LINE_PRESETS[presets.get(path)!] })
    );
  }
  frame = requestAnimationFrame(tick);
}

function update() {
  const shouldRun = visible.size > 0 && !reducedMotion.matches;
  if (shouldRun && !frame) {
    last = 0;
    frame = requestAnimationFrame(tick);
  } else if (!shouldRun && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const path = entry.target.querySelector('path');
    if (!path) continue;
    if (entry.isIntersecting) visible.add(path);
    else visible.delete(path);
  }
  update();
});

for (const svg of document.querySelectorAll<SVGSVGElement>(
  'svg.line[data-preset]'
)) {
  const path = svg.querySelector('path');
  const preset = svg.dataset.preset;
  if (!path || !preset || !(preset in LINE_PRESETS)) continue;
  presets.set(path, preset as LinePreset);
  observer.observe(svg);
}

reducedMotion.addEventListener('change', update);
