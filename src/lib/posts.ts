import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

/** Published posts, newest first. Drafts are included in `npm run dev`. */
export async function posts(): Promise<Post[]> {
  const all = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => +b.data.date - +a.data.date);
}

export const urlOf = (p: Post) => `/blog/${p.id}/`;

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Minutes to read, counting each display equation as about ten words. */
export function readingTime(body = '') {
  const equations = body.match(/\$\$[\s\S]*?\$\$/g)?.length ?? 0;
  const words = body.replace(/\$\$[\s\S]*?\$\$/g, ' ').split(/\s+/).length;
  return Math.max(1, Math.round((words + equations * 10) / 220));
}
