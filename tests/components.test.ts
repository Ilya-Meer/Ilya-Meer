import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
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
