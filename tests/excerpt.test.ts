import { describe, expect, it } from 'vitest';
import { excerpt } from '../src/lib/excerpt';

describe('excerpt', () => {
  it("is the first paragraph's text", () => {
    expect(excerpt('<p>One two three.</p><p>Four.</p>')).toBe('One two three.');
  });

  it('drops inline markup and decodes entities', () => {
    expect(
      excerpt(
        '<p>Reading <em>A Pattern Language</em> &amp; <a href="/x/">more</a>.</p>'
      )
    ).toBe('Reading A Pattern Language & more.');
  });

  it('cuts a long paragraph at a word boundary and adds an ellipsis', () => {
    expect(excerpt(`<p>${'word '.repeat(60)}</p>`, 20)).toBe(
      'word word word word…'
    );
  });

  it('skips paragraphs without text, such as one holding only an image', () => {
    expect(
      excerpt(
        '<figure><p><img src="/a.jpg" alt="A poster"></p></figure><p>The copy.</p>'
      )
    ).toBe('The copy.');
  });

  it('is empty when there is no paragraph', () => {
    expect(excerpt('<h2>Only a heading</h2>')).toBe('');
  });
});
