import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import rehypeKatex from 'rehype-katex';
import { remarkBlocks } from './src/lib/remark-blocks.mjs';
import { rehypeFigures } from './src/lib/rehype-figures.mjs';

export default defineConfig({
  site: 'https://neuralnoble.github.io',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  // Addresses from the old MkDocs site that no longer have a page of their own.
  redirects: {
    '/Projects': '/',
    '/experiments': '/blog/',
    '/about': '/',
    '/notes': '/blog/',
    '/notes/broadcasting-pytorch': '/blog/broadcasting-pytorch/',
    '/blog/archive/2025/09': '/blog/',
    '/blog/archive/2025/11': '/blog/',
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkDirective, remarkBlocks],
      rehypePlugins: [rehypeKatex, rehypeFigures],
    }),
    shikiConfig: {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
      defaultColor: false,
    },
  },
});
