import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

interface Dated {
  id: string;
  data: { date: Date };
}

/** All posts, newest first. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts');
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** The post published before the one with `id`, given posts sorted newest first. */
export function previousPost<T extends Dated>(
  posts: T[],
  id: string
): T | undefined {
  const index = posts.findIndex((post) => post.id === id);
  return index === -1 ? undefined : posts[index + 1];
}

/** The post published after the one with `id`, given posts sorted newest first. */
export function nextPost<T extends Dated>(
  posts: T[],
  id: string
): T | undefined {
  const index = posts.findIndex((post) => post.id === id);
  return index > 0 ? posts[index - 1] : undefined;
}

/** Posts grouped by UTC year, newest year first, keeping their order within each year. */
export function groupByYear<T extends Dated>(
  posts: T[]
): { year: number; posts: T[] }[] {
  const groups: { year: number; posts: T[] }[] = [];
  for (const post of posts) {
    const year = post.data.date.getUTCFullYear();
    const last = groups.at(-1);
    if (last?.year === year) last.posts.push(post);
    else groups.push({ year, posts: [post] });
  }
  return groups;
}
