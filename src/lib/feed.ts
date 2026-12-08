// Turns rendered posts into RSS items. Feed readers show the HTML on their
// own site, without our CSS or scripts, so links must be absolute and the
// animated line becomes a plain rule.
import type { RSSFeedItem } from '@astrojs/rss';
import type { Post } from './posts';
import { plainTitle } from './titles';

/** Values that already work anywhere: anything with a scheme (https:, mailto:, data:) and in-page anchors. */
const WORKS_ANYWHERE = /^(?:[a-z][a-z0-9+.-]*:|#)/i;

/** Make relative src and href values absolute, resolved against `base` (the post's URL). */
export function absolutise(html: string, base: string): string {
  // Find real tags first, then the attributes inside them. A code block that
  // shows HTML escapes its brackets (&lt;img …&gt;), so it never matches here.
  return html.replace(/<[a-z][^>]*>/gi, (tag) =>
    tag.replace(/(\s(?:src|href)=")([^"]*)"/g, (attribute, start: string, value: string) =>
      WORKS_ANYWHERE.test(value) ? attribute : `${start}${new URL(value, base).href}"`,
    ),
  );
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** Turn &amp;, &#39;, &#x2019; and friends back into characters. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entity, name: string) => {
    if (name[0] !== '#') return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
    const hex = name[1] === 'x' || name[1] === 'X';
    return String.fromCodePoint(parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10));
  });
}

/** A paragraph's contents as plain text on one line. */
function plainText(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

/**
 * The first paragraph with text in it (not one holding only an image), as
 * plain text, cut to at most `max` characters at a word boundary.
 */
export function excerpt(html: string, max = 200): string {
  const paragraphs = html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi);
  const text = paragraphs.map(([, inner]) => plainText(inner)).find((t) => t !== '') ?? '';
  if (text.length <= max) return text;
  // Look one character past the limit, so a space right at the limit counts.
  const lastSpace = text.slice(0, max + 1).lastIndexOf(' ');
  return `${text.slice(0, lastSpace > 0 ? lastSpace : max).trimEnd()}…`;
}

/** The moving line before the references (see lineSvg). */
const LINE = /<svg class="line"[\s\S]*?<\/svg>/g;

/** A post's HTML as a feed reader should get it. */
export function feedContent(html: string, base: string): string {
  return absolutise(html.replace(LINE, '<hr>'), base);
}

/** Plain text made safe to read as HTML. */
function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** One feed item; `html` is the post's rendered body. */
export function feedItem(post: Post, html: string, site: string | URL): RSSFeedItem {
  const link = new URL(`/${post.id}/`, site).href;
  return {
    title: plainTitle(post.data.title),
    link,
    pubDate: post.data.date,
    // Most posts have no description of their own. Readers treat this field
    // as HTML, so plain text like "dev/<name>" has to be escaped.
    description: escapeHtml(post.data.description || excerpt(html)),
    content: feedContent(html, link),
  };
}
