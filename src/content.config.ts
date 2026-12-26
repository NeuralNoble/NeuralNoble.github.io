import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    /** Shows "in progress" beside the date. */
    inProgress: z.boolean().default(false),
    /** Drafts show in `npm run dev` and are left out of the published site. */
    draft: z.boolean().default(false),
    /** The picture beside the post in lists: a path such as /blog/assets/post/cover.jpg (an .mp4 plays muted on a loop), or plot:gelu for a figure from plots.mjs. */
    image: z.string().optional(),
    /** Lists the post on the home page. */
    featured: z.boolean().default(false),
    /** Hides the description under the title, for posts that open with their own first lines. */
    hideLede: z.boolean().default(false),
    /** Which GitHub discussion holds the comments. Only needed if the title changes after publishing. */
    commentsTerm: z.string().optional(),
  }),
});

export const collections = { blog };
