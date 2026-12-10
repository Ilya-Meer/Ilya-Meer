// Rearranges the homepage wall on each visit: shuffles the notes, then places
// three hand-picked notes at random spots in the part of the wall that's
// readable (above the fade) and highlights them. Without JavaScript the wall
// stays as built: newest notes first.
import { placeAt, positions, sample, shuffle } from '../lib/shuffle';

const COUNT = 3;

interface Note {
  text: string;
  favourite: boolean;
}

const wall = document.querySelector<HTMLElement>('.wall');
if (wall) {
  // Measuring needs the real fonts; the built wall shows until they're in.
  document.fonts.ready.then(() => arrange(wall));
}

function arrange(wall: HTMLElement) {
  const paragraph = wall.querySelector('p')!;
  const notes: Note[] = [
    ...paragraph.querySelectorAll<HTMLElement>('[data-note]'),
  ].map((el) => ({
    text: el.textContent ?? '',
    favourite: el.hasAttribute('data-favourite'),
  }));

  const picks = sample(
    notes.filter((note) => note.favourite),
    COUNT
  );
  const rest = shuffle(notes.filter((note) => !picks.includes(note)));

  // How many notes fit above the fade, before the picks go in.
  render(paragraph, rest, new Set());
  let limit = readableCount(wall, paragraph);

  // Picks can be longer than the notes they displace and push themselves
  // under the fade, so narrow the range until every highlight is readable.
  for (;;) {
    const order = placeAt(rest, picks, positions(limit, picks.length));
    const lit = new Set(picks);
    if (lit.size < COUNT) {
      // Fewer than three hand-picked notes exist: top up with readable ones.
      const readable = order.slice(0, limit).filter((note) => !lit.has(note));
      for (const note of sample(readable, COUNT - lit.size)) lit.add(note);
    }
    render(paragraph, order, lit);
    if (allReadable(wall, paragraph) || limit <= COUNT) return;
    limit -= 1;
  }
}

function render(paragraph: HTMLElement, order: Note[], lit: Set<Note>) {
  const fragment = document.createDocumentFragment();
  order.forEach((note, i) => {
    const span = document.createElement('span');
    span.dataset.note = '';
    if (lit.has(note)) span.className = 'lit';
    span.textContent = note.text;
    fragment.append(span, i < order.length - 1 ? ', ' : '.');
  });
  paragraph.replaceChildren(fragment);
}

/** The y coordinate where the fade starts; notes ending above it are readable. */
function clearBottom(wall: HTMLElement): number {
  const style = getComputedStyle(wall);
  const height = parseFloat(style.getPropertyValue('--wall-height'));
  const fade = parseFloat(style.getPropertyValue('--wall-fade'));
  return wall.getBoundingClientRect().top + height - fade;
}

function isReadable(span: Element, bottom: number): boolean {
  const lines = span.getClientRects();
  return lines.length > 0 && lines[lines.length - 1].bottom <= bottom;
}

function readableCount(wall: HTMLElement, paragraph: HTMLElement): number {
  const bottom = clearBottom(wall);
  const spans = [...paragraph.querySelectorAll('[data-note]')];
  const first = spans.findIndex((span) => !isReadable(span, bottom));
  return first === -1 ? spans.length : first;
}

function allReadable(wall: HTMLElement, paragraph: HTMLElement): boolean {
  const bottom = clearBottom(wall);
  return [...paragraph.querySelectorAll('.lit')].every((span) =>
    isReadable(span, bottom)
  );
}
