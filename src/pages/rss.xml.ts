import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { entries, urlOf } from '../lib/posts';
import { site } from '../lib/site';

export async function GET(context: APIContext) {
  return rss({
    title: site.name,
    description: site.description,
    site: context.site!,
    items: (await entries('blog', 'notes')).map((e) => ({
      title: e.data.title,
      description: e.data.description,
      pubDate: e.data.date,
      link: urlOf(e),
    })),
  });
}
