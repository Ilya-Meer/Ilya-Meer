// A post's opening as plain text: the feed's summaries and pages' meta
// descriptions both use it.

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
  return text.replace(
    /&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi,
    (entity, name: string) => {
      if (name[0] !== '#') return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
      const hex = name[1] === 'x' || name[1] === 'X';
      return String.fromCodePoint(
        parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10)
      );
    }
  );
}

/** A paragraph's contents as plain text on one line. */
function plainText(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The first paragraph with text in it (not one holding only an image), as
 * plain text, cut to at most `max` characters at a word boundary.
 */
export function excerpt(html: string, max = 200): string {
  const paragraphs = html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi);
  const text =
    paragraphs.map(([, inner]) => plainText(inner)).find((t) => t !== '') ?? '';
  if (text.length <= max) return text;
  // Look one character past the limit, so a space right at the limit counts.
  const lastSpace = text.slice(0, max + 1).lastIndexOf(' ');
  return `${text.slice(0, lastSpace > 0 ? lastSpace : max).trimEnd()}…`;
}
