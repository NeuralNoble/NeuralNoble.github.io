import { readFile } from 'node:fs/promises';
import satori from 'satori';
import sharp from 'sharp';
import { posts } from '../../lib/posts';
import { site } from '../../lib/site';

// The preview card shown when a page is shared, drawn at build time.
export async function getStaticPaths() {
  return [
    { params: { slug: 'home' }, props: { title: site.author, kicker: site.name } },
    ...(await posts()).map((p) => ({ params: { slug: `blog/${p.id}` }, props: { title: p.data.title, kicker: site.author } })),
  ];
}

const font = (w: number) =>
  readFile(`node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff2`);
const fonts = [
  { name: 'Inter', data: await font(500), weight: 500 as const },
  { name: 'Inter', data: await font(600), weight: 600 as const },
];

export async function GET({ props }: { props: { title: string; kicker: string } }) {
  const svg = await satori(
    {
      type: 'div',
      props: {
        style: { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 80, background: '#fff', color: '#111', fontFamily: 'Inter' },
        children: [
          {
            type: 'div',
            props: {
              style: { display: 'flex', alignItems: 'center', gap: 16, fontSize: 30, fontWeight: 500 },
              children: [
                { type: 'div', props: { style: { width: 18, height: 18, borderRadius: 9, background: '#d62d20' } } },
                props.kicker,
              ],
            },
          },
          { type: 'div', props: { style: { fontSize: 68, fontWeight: 600, lineHeight: 1.12, letterSpacing: -1.5, maxWidth: 960 }, children: props.title } },
        ],
      },
    } as any,
    { width: 1200, height: 630, fonts },
  );
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
