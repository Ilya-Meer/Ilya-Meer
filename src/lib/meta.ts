// What a page tells search engines and link previews (LinkedIn, Slack,
// Messages, X) about itself. Base.astro writes these into <head>.
import { excerpt } from './excerpt';

/** A post's description: its own, or else its opening paragraph. */
export function pageDescription(own: string, html: string): string {
  return own.trim() || excerpt(html);
}

export interface SocialTag {
  /** Open Graph tags use property=, Twitter's use name=. */
  attribute: 'property' | 'name';
  key: string;
  content: string;
}

interface Page {
  title: string;
  description: string;
  url: string;
  type: 'website' | 'article';
}

export function socialTags({
  title,
  description,
  url,
  type,
}: Page): SocialTag[] {
  const og = (key: string, content: string): SocialTag => ({
    attribute: 'property',
    key: `og:${key}`,
    content,
  });
  const twitter = (key: string, content: string): SocialTag => ({
    attribute: 'name',
    key: `twitter:${key}`,
    content,
  });
  return [
    og('title', title),
    og('description', description),
    og('type', type),
    og('url', url),
    twitter('card', 'summary'),
    twitter('title', title),
    twitter('description', description),
  ];
}
