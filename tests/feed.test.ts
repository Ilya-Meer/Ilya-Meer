import { describe, expect, it } from 'vitest';
import { absolutise, excerpt, feedContent, feedItem } from '../src/lib/feed';
import { lineSvg } from '../src/lib/line';
import type { Post } from '../src/lib/posts';

const SITE = 'https://www.ilyameerovich.com';
const POST_URL = `${SITE}/carrier/`;

describe('absolutise', () => {
  it('makes root-relative src and href absolute', () => {
    expect(absolutise('<img src="/_astro/a.jpg"><a href="/writing/">all</a>', POST_URL)).toBe(
      `<img src="${SITE}/_astro/a.jpg"><a href="${SITE}/writing/">all</a>`,
    );
  });

  it('resolves paths relative to the post', () => {
    expect(absolutise('<a href="../tea/">tea</a><a href="notes/">notes</a>', POST_URL)).toBe(
      `<a href="${SITE}/tea/">tea</a><a href="${SITE}/carrier/notes/">notes</a>`,
    );
  });

  it('leaves absolute, mailto and fragment links alone', () => {
    const html =
      '<a href="https://example.com/a">x</a><a href="mailto:hi@example.com">y</a><a href="#references">z</a>';
    expect(absolutise(html, POST_URL)).toBe(html);
  });

  it('keeps the other attributes of a tag as they were', () => {
    expect(absolutise('<img alt="A cup" src="/_astro/a.jpg" width="719">', POST_URL)).toBe(
      `<img alt="A cup" src="${SITE}/_astro/a.jpg" width="719">`,
    );
  });

  it('changes attributes inside tags only, not text that looks like one', () => {
    // How a code block shows HTML: the brackets are escaped, so it isn't a tag.
    const html = '<pre><code>&lt;img src="/logo.png"&gt;</code></pre>';
    expect(absolutise(html, POST_URL)).toBe(html);
  });
});

describe('excerpt', () => {
  it("is the first paragraph's text", () => {
    expect(excerpt('<p>One two three.</p><p>Four.</p>')).toBe('One two three.');
  });

  it('drops inline markup and decodes entities', () => {
    expect(excerpt('<p>Reading <em>A Pattern Language</em> &amp; <a href="/x/">more</a>.</p>')).toBe(
      'Reading A Pattern Language & more.',
    );
  });

  it('cuts a long paragraph at a word boundary and adds an ellipsis', () => {
    expect(excerpt(`<p>${'word '.repeat(60)}</p>`, 20)).toBe('word word word word…');
  });

  it('skips paragraphs without text, such as one holding only an image', () => {
    expect(excerpt('<figure><p><img src="/a.jpg" alt="A poster"></p></figure><p>The copy.</p>')).toBe('The copy.');
  });

  it('is empty when there is no paragraph', () => {
    expect(excerpt('<h2>Only a heading</h2>')).toBe('');
  });
});

describe('feedContent', () => {
  it('replaces the moving line with a plain rule', () => {
    const html = `<p>Body.</p>${lineSvg('post')}<h3>References</h3>`;
    expect(feedContent(html, POST_URL)).toBe('<p>Body.</p><hr><h3>References</h3>');
  });

  it('makes links absolute', () => {
    expect(feedContent('<img src="/_astro/a.jpg">', POST_URL)).toBe(`<img src="${SITE}/_astro/a.jpg">`);
  });
});

describe('feedItem', () => {
  const post = (description: string) =>
    ({
      id: 'carrier',
      data: { title: 'Reading _A Pattern Language_', date: new Date('2024-03-01'), description },
    }) as Post;
  const html = `<p>First paragraph.</p><p>Second.</p>${lineSvg('post')}<p><a href="/tea/">tea</a></p>`;

  it('describes the post for a feed reader', () => {
    expect(feedItem(post(''), html, SITE)).toEqual({
      title: 'Reading A Pattern Language',
      link: POST_URL,
      pubDate: new Date('2024-03-01'),
      description: 'First paragraph.',
      content: feedContent(html, POST_URL),
    });
  });

  it('escapes the description, since readers treat it as HTML', () => {
    const code = '<p>Branches look like <code>dev/&lt;name&gt;/AB-12</code> &amp; so on.</p>';
    expect(feedItem(post(''), code, SITE).description).toBe('Branches look like dev/&lt;name&gt;/AB-12 &amp; so on.');
    expect(feedItem(post('Fish & <chips>'), code, SITE).description).toBe('Fish &amp; &lt;chips&gt;');
  });

  it("uses the post's own description when it has one", () => {
    expect(feedItem(post('About metaphors.'), html, SITE).description).toBe('About metaphors.');
  });
});
