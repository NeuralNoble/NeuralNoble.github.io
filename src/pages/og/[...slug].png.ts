import { readFile } from 'node:fs/promises';
import satori from 'satori';
import sharp from 'sharp';
import { entries } from '../../lib/posts';
import { heroPaths } from '../../lib/hero.mjs';
import { site } from '../../lib/site';

// The preview card shown when a page is shared, drawn at build time.
export async function getStaticPaths() {
  const posts = await entries('blog', 'notes');
  return [
    { params: { slug: 'home' }, props: { title: site.author } },
    ...posts.map((e) => ({ params: { slug: `${e.collection}/${e.id}` }, props: { title: e.data.title } })),
  ];
}

const font = await readFile(
  'node_modules/@fontsource/familjen-grotesk/files/familjen-grotesk-latin-700-normal.woff2',
);

export async function GET({ props }: { props: { title: string } }) {
  const { area } = heroPaths(1200, 630);
  const text = await satori(
    {
      type: 'div',
      props: {
        style: { display: 'flex', flexDirection: 'column', padding: 64, color: '#2a0f1f', gap: 20 },
        children: [
          { type: 'div', props: { style: { fontSize: 32 }, children: site.name } },
          {
            type: 'div',
            props: {
              style: { fontSize: props.title.length > 28 ? 68 : 96, lineHeight: 1.05, maxWidth: 720, letterSpacing: -1 },
              children: props.title,
            },
          },
        ],
      },
    } as any,
    { width: 1200, height: 630, fonts: [{ name: 'Familjen', data: font, weight: 700 }] },
  );
  const ground = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#eeb12b"/><path d="${area}" fill="#5a1a3c"/></svg>`;
  const png = await sharp(Buffer.from(ground)).composite([{ input: Buffer.from(text) }]).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
