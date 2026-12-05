export interface TitlePart {
  text: string;
  em: boolean;
}

/**
 * Split a title into plain and italic parts. Underscores mark italics,
 * e.g. "Reading _A Pattern Language_" for a book title.
 */
export function titleParts(title: string): TitlePart[] {
  return title
    .split('_')
    .map((text, index) => ({ text, em: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}

/** The title without italic markers, for <title>, meta tags and the feed. */
export function plainTitle(title: string): string {
  return title.replaceAll('_', '');
}
