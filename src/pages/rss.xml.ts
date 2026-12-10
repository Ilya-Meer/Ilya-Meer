// /rss.xml: every post, newest first, in full. Runs once, at build time.
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { render } from 'astro:content';
import { feedItem } from '../lib/feed';
import { getPosts } from '../lib/posts';
import { SITE_DESCRIPTION, SITE_TITLE } from '../lib/site';

export async function GET(context: APIContext) {
  const site = context.site;
  if (!site)
    throw new Error('`site` must be set in astro.config.mjs for the feed');

  // The container renders a post's body outside a page, the same way the
  // page does, so its images come out as the optimised /_astro/ files.
  const container = await AstroContainer.create();
  const items = await Promise.all(
    (await getPosts()).map(async (post) => {
      const { Content } = await render(post);
      return feedItem(post, await container.renderToString(Content), site);
    })
  );

  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site,
    items,
    // The feed's own address, which validators and some readers expect.
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<atom:link href="${new URL('/rss.xml', site)}" rel="self" type="application/rss+xml"/>`,
  });
}
