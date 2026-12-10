import { describe, expect, it } from 'vitest';
import { markdownToHtml } from 'satteri';
import { referencesLine } from '../src/markdown/references';

const render = (md: string) =>
  markdownToHtml(md, { hastPlugins: [referencesLine()] }).html;
const count = (html: string) => html.split('class="line"').length - 1;

describe('referencesLine', () => {
  it('puts the line immediately before the References heading', () => {
    const html = render('a\n\n### References\n\nb');
    expect(count(html)).toBe(1);
    expect(html.indexOf('class="line"')).toBeLessThan(html.indexOf('<h3'));
    expect(html.indexOf('<p>a</p>')).toBeLessThan(html.indexOf('class="line"'));
  });

  it('puts the line at the end when there is no References heading', () => {
    const html = render('a\n\nb');
    expect(count(html)).toBe(1);
    expect(html.trimEnd().endsWith('</svg>')).toBe(true);
  });

  it('matches the heading at any level and in any case', () => {
    const html = render('a\n\n## references\n\nb');
    expect(html.indexOf('class="line"')).toBeLessThan(html.indexOf('<h2'));
  });

  it('adds only one line when References appears twice', () => {
    expect(count(render('### References\n\nx\n\n### References\n\ny'))).toBe(1);
  });
});
