import { getCollection, type CollectionEntry } from 'astro:content';

export type Section = 'blog' | 'notes';
export type Entry = CollectionEntry<'blog'> | CollectionEntry<'notes'>;

export async function entries(...sections: Section[]): Promise<Entry[]> {
  const lists = await Promise.all(
    sections.map((s) => getCollection(s, ({ data }) => import.meta.env.DEV || !data.draft)),
  );
  return (lists.flat() as Entry[]).sort((a, b) => +b.data.date - +a.data.date);
}

export const urlOf = (e: Entry) => `/${e.collection}/${e.id}/`;

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Minutes to read, counting each display equation as about ten words. */
export function readingTime(body = '') {
  const equations = body.match(/\$\$[\s\S]*?\$\$/g)?.length ?? 0;
  const words = body.replace(/\$\$[\s\S]*?\$\$/g, ' ').split(/\s+/).length;
  return Math.max(1, Math.round((words + equations * 10) / 220));
}
