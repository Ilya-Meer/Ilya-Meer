import { describe, expect, it } from 'vitest';
import { pageDescription, socialTags } from '../src/lib/meta';

describe('pageDescription', () => {
  it("uses the post's own description when it has one", () => {
    expect(pageDescription('Written by hand.', '<p>First paragraph.</p>')).toBe(
      'Written by hand.'
    );
  });

  it('falls back to the opening of the post', () => {
    expect(pageDescription('', '<p>First paragraph.</p><p>Second.</p>')).toBe(
      'First paragraph.'
    );
  });
});

describe('socialTags', () => {
  const tags = socialTags({
    title: 'Carrier',
    description: 'A post about metaphor.',
    url: 'https://www.ilyameerovich.com/carrier/',
    type: 'article',
  });
  const content = (key: string) => tags.find((tag) => tag.key === key)?.content;

  it('describes the page for link previews (Open Graph)', () => {
    expect(content('og:title')).toBe('Carrier');
    expect(content('og:description')).toBe('A post about metaphor.');
    expect(content('og:type')).toBe('article');
    expect(content('og:url')).toBe('https://www.ilyameerovich.com/carrier/');
  });

  it('describes the page for X/Twitter cards', () => {
    expect(content('twitter:card')).toBe('summary');
    expect(content('twitter:title')).toBe('Carrier');
    expect(content('twitter:description')).toBe('A post about metaphor.');
  });

  it('uses property= for Open Graph and name= for Twitter, as each expects', () => {
    for (const tag of tags)
      expect(tag.attribute).toBe(
        tag.key.startsWith('og:') ? 'property' : 'name'
      );
  });
});
