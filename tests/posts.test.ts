import { describe, expect, it } from 'vitest';
import { groupByYear, nextPost, previousPost } from '../src/lib/posts';

const post = (id: string, date: string) => ({
  id,
  data: { date: new Date(date) },
});
// Newest first, as getPosts() returns them.
const posts = [
  post('newest', '2026-01-31T13:21:11Z'),
  post('second', '2025-06-27T21:03:22Z'),
  post('oldest', '2025-01-01T03:00:00Z'),
];

describe('previousPost', () => {
  it('returns the next-older post', () => {
    expect(previousPost(posts, 'newest')?.id).toBe('second');
  });

  it('returns undefined for the oldest post', () => {
    expect(previousPost(posts, 'oldest')).toBeUndefined();
  });
});

describe('nextPost', () => {
  it('returns the next-newer post', () => {
    expect(nextPost(posts, 'oldest')?.id).toBe('second');
  });

  it('returns undefined for the newest post', () => {
    expect(nextPost(posts, 'newest')).toBeUndefined();
  });

  it('returns undefined for an unknown id', () => {
    expect(nextPost(posts, 'missing')).toBeUndefined();
  });
});

describe('groupByYear', () => {
  it('groups by UTC year, newest year first, keeping order within a year', () => {
    const groups = groupByYear(posts);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025]);
    expect(groups[1].posts.map((p) => p.id)).toEqual(['second', 'oldest']);
  });
});
