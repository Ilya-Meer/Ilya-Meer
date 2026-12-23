import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseCoffeeRow } from '../src/lib/coffee';
import CoffeeEntry from '../src/components/CoffeeEntry.astro';
import Fields from '../src/components/Fields.astro';
import Footer from '../src/components/Footer.astro';
import Header from '../src/components/Header.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

const anchors = (html: string) => html.match(/<a\b[^>]*>/g) ?? [];

describe('Header', () => {
  it('marks only the current page in the nav', async () => {
    const html = await container.renderToString(Header, {
      props: { current: 'writing' },
    });
    const current = anchors(html).filter((a) =>
      a.includes('aria-current="page"')
    );
    expect(current).toHaveLength(1);
    expect(current[0]).toContain('href="/writing/"');
  });

  // The link's name is whatever text shows, plus a hidden ", home", so it
  // always contains the visible words: voice control users say what they see.
  it('names the home link by its visible text, plus a hidden ", home"', async () => {
    const html = await container.renderToString(Header);
    const home = html.match(/<a\b[^>]*href="\/"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? '';
    expect(home).not.toContain('aria-label');
    expect(home).toMatch(/<span class="full"[^>]*>ilya meerovich<\/span>/);
    expect(home).toMatch(/<span class="short"[^>]*>ilya m\.<\/span>/);
    expect(home).toMatch(/<span class="visually-hidden"[^>]*>, home<\/span>/);
  });

  it('opens GitHub and LinkedIn in a new tab, and site pages in the same one', async () => {
    const html = await container.renderToString(Header);
    const link = (href: string) =>
      anchors(html).find((a) => a.includes(`href="${href}"`)) ?? '';
    for (const href of [
      'https://github.com/Ilya-Meer/',
      'https://www.linkedin.com/in/ilya-meerovich/',
    ]) {
      expect(link(href)).toContain('target="_blank"');
      expect(link(href)).toContain('rel="noopener"');
    }
    expect(link('/writing/')).not.toContain('target=');
    expect(link('/')).not.toContain('target=');
  });

  // On an essay, "writing" is the section the reader is in, not the page
  // itself: underlined all the same, but announced as "current", not "current page".
  it('marks the section, not the page, when given a section', async () => {
    const html = await container.renderToString(Header, {
      props: { section: 'writing' },
    });
    const writing = anchors(html).find((a) => a.includes('href="/writing/"'));
    expect(writing).toContain('aria-current="true"');
    expect(html).not.toContain('aria-current="page"');
  });

  it('marks nothing when there is no current page', async () => {
    const html = await container.renderToString(Header);
    expect(html).not.toContain('aria-current');
  });
});

describe('Footer', () => {
  it('shows the years, links the feed and has no tasting-notes link', async () => {
    const html = await container.renderToString(Footer);
    expect(html).toContain(`© 2019–${new Date().getUTCFullYear()}`);
    expect(html).toContain('href="/rss.xml"');
    expect(html.toLowerCase()).not.toContain('tasting notes');
  });

  it('opens the source link on GitHub in a new tab, and the feed in the same one', async () => {
    const html = await container.renderToString(Footer);
    const link = (href: string) =>
      anchors(html).find((a) => a.includes(`href="${href}"`)) ?? '';
    expect(link('https://github.com/Ilya-Meer/Ilya-Meer')).toContain(
      'target="_blank"'
    );
    expect(link('https://github.com/Ilya-Meer/Ilya-Meer')).toContain(
      'rel="noopener"'
    );
    expect(link('/rss.xml')).not.toContain('target=');
  });
});

describe('Fields', () => {
  const paragraphs = (html: string) =>
    [...html.matchAll(/<p\b[^>]*>([^<]*)<\/p>/g)].map((m) => m[1]);

  // A blank line in a sheet cell may hold stray spaces, or be several lines.
  it('splits a wide field into paragraphs at blank lines, keeping single line breaks', async () => {
    const html = await container.renderToString(Fields, {
      props: {
        items: [
          {
            label: 'notes',
            value: 'One.\n\nTwo,\nstill two.\n \n\nThree.',
            wide: true,
          },
        ],
      },
    });
    expect(paragraphs(html)).toEqual(['One.', 'Two,\nstill two.', 'Three.']);
  });
});

describe('CoffeeEntry', () => {
  const row = [
    '',
    'SEY',
    'Producer: Susan Meneses\nOrigin: San Adolfo, Huila, Colombia',
    '1730',
    'Pink Bourbon',
    'Washed',
    'Hibiscus / Blueberry',
    'Brewed by W.',
    'SEY',
    'Nov 14, 2026',
  ];
  const render = () =>
    container.renderToString(CoffeeEntry, {
      props: { entry: parseCoffeeRow(row) },
    });
  const labels = (html: string) =>
    [...html.matchAll(/<dt[^>]*>([^<]*)<\/dt>/g)].map((m) => m[1]);

  // Like a tea entry: the date, then the name as a heading, so each entry starts visibly.
  it('opens with the date, then the name, or roaster · origin, as a heading', async () => {
    const html = await render();
    expect(html).toMatch(
      /<p[^>]*class="[^"]*date[^"]*"[^>]*>2026-11-14<\/p>\s*<h2[^>]*>SEY · San Adolfo, Huila, Colombia<\/h2>/
    );
  });

  it('labels fields in lowercase without colons, as on the tea page', async () => {
    expect(labels(await render())).toEqual([
      'producer',
      'farm',
      'origin',
      'varietal',
      'process',
      'roaster',
      'tasting notes',
      'elevation',
      'purchase location',
      'notes',
    ]);
  });
});
