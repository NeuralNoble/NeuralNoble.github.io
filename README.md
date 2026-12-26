# Epoch Notes

Aman Anand's personal site and blog, at [neuralnoble.github.io](https://neuralnoble.github.io). Built with [Astro](https://astro.build). Pushing to `main` builds the site and publishes it.

## Run it locally

Needs Node 22.23.4 or newer.

```sh
npm install
npm run dev
```

## Write a post

Add a Markdown file to `src/content/blog/`. The file name becomes the address, so `swiglu.md` is published at `/blog/swiglu/`.

```md
---
title: SwiGLU, step by step
description: One sentence for the lists, search engines and share cards.
date: 2026-12-25
draft: true
---
```

Add `featured: true` to list a post on the home page. `image:` sets the picture beside it in lists: a path like `/blog/assets/post/cover.jpg` (an `.mp4` plays muted on a loop), or `plot:gelu` for a figure from `src/lib/plots.mjs`. Drafts show up in `npm run dev` only. Remove the `draft` line to publish. `inProgress: true` marks a published post as unfinished.

Inside a post:

| Write | To get |
| --- | --- |
| `$x^2$`, or `$$` on its own line above and below | Math |
| `:::note[Title]` … `:::` | A callout. Also `info`, `tip`, `example`, `question`, `abstract`, `warning` |
| `:::details[Title]` … `:::` | A section that opens on click |
| `::plot{name="gelu"}` | A figure from `src/lib/plots.mjs`, where you can add more |

If you rename a post after people have commented, set `commentsTerm` to `Old title - Epoch Notes` so it keeps its comments.

## Where things are

- `src/lib/site.ts`: links, resume link and the experience list on the home page
- `src/pages/`: the home page and the blog list
- `src/styles/global.css`: colours, type and layout
