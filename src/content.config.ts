import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const schema = z.object({
  title: z.string(),
  description: z.string(),
  date: z.coerce.date(),
  /** Shows an "in progress" line on the post. */
  inProgress: z.boolean().default(false),
  /** Drafts show in `npm run dev` and are left out of the published site. */
  draft: z.boolean().default(false),
  /** Which GitHub discussion holds the comments. Only needed if the title changes after publishing. */
  commentsTerm: z.string().optional(),
});

const collection = (name: string) =>
  defineCollection({ loader: glob({ pattern: '**/*.md', base: `./src/content/${name}` }), schema });

export const collections = { blog: collection('blog'), notes: collection('notes') };
