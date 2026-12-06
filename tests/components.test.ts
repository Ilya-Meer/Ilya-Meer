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
    const html = await container.renderToString(Header, { props: { current: 'writing' } });
    const current = anchors(html).filter((a) => a.includes('aria-current="page"'));
    expect(current).toHaveLength(1);
    expect(current[0]).toContain('href="/writing/"');
  });

  it('names the home link in full, with a short form for phones', async () => {
    const html = await container.renderToString(Header);
    const home = anchors(html).find((a) => a.includes('href="/"'));
    expect(home).toContain('aria-label="Ilya Meerovich, home"');
    expect(html).toContain('ilya meerovich');
    expect(html).toContain('ilya m.');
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
});
