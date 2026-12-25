// The figures used in posts and on the home page, drawn as SVG at build time.
// Write ::plot{name="gelu"} in a post to place one.

/** Error function (Numerical Recipes erfcc, absolute error below 1.2e-7). */
export function erf(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const c = [
    -1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806,
    0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277,
  ];
  const poly = c.reduceRight((sum, k) => sum * t + k, 0);
  const r = 1 - t * Math.exp(-z * z + poly);
  return x >= 0 ? r : -r;
}
export const normalCdf = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
export const gelu = (x) => x * normalCdf(x);
const sigmoid = (x) => 1 / (1 + Math.exp(-x));

export const plots = {
  'normal-pdf': {
    title: 'Standard normal distribution (PDF)',
    x: [-4, 4, 1], y: [0, 0.4, 0.1],
    curves: [{ fn: (x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI), fill: true }],
  },
  gelu: {
    title: 'GELU(x) = x · Φ(x)',
    x: [-4, 4, 1], y: [-1, 4, 1],
    curves: [{ fn: gelu }],
  },
  'exp-minus-u2': {
    title: 'exp(−u²), symmetric about the y-axis',
    x: [-4, 4, 1], y: [0, 1, 0.25],
    curves: [{ fn: (x) => Math.exp(-x * x), fill: true }],
  },
  'tanh-vs-erf': {
    title: 'tanh and erf have similar S-shaped curves',
    x: [-4, 4, 1], y: [-1, 1, 0.5],
    curves: [
      { fn: Math.tanh, label: 'tanh(x)' },
      { fn: (x) => erf(x / Math.SQRT2), label: 'erf(x / √2)', second: true },
    ],
  },
  sigmoid: {
    title: 'Sigmoid function σ(z)',
    x: [-10, 10, 2.5], y: [0, 1, 0.25],
    curves: [{ fn: sigmoid }],
  },
  'sigmoid-derivative': {
    title: 'Derivative of the sigmoid, with z = −3 and z = 3 marked',
    x: [-6, 6, 1], y: [0, 0.25, 0.05],
    curves: [{ fn: (x) => sigmoid(x) * (1 - sigmoid(x)), fill: true }],
    marks: [-3, 3],
  },
};

const fmt = (n) => String(+n.toFixed(2)).replace('-', '−');
const steps = ([lo, hi, step]) =>
  Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => +(lo + i * step).toFixed(6));

export function plotSvg(name) {
  const p = plots[name];
  if (!p) throw new Error(`No plot named "${name}". Known plots: ${Object.keys(plots).join(', ')}`);
  const W = 640, H = 330, L = 48, R = 14, T = 14, B = 34;
  const [x0, x1] = p.x, [y0, y1] = p.y;
  const X = (x) => +(L + ((x - x0) / (x1 - x0)) * (W - L - R)).toFixed(1);
  const Y = (y) => +(H - B - ((y - y0) / (y1 - y0)) * (H - T - B)).toFixed(1);
  const line = (fn) =>
    Array.from({ length: 161 }, (_, i) => x0 + (i / 160) * (x1 - x0))
      .map((x, i) => `${i ? 'L' : 'M'}${X(x)} ${Y(fn(x))}`)
      .join('');

  let s = '';
  for (const y of steps(p.y)) {
    s += `<path class="${y === 0 ? 'axis' : 'grid'}" d="M${L} ${Y(y)}H${W - R}"/>`;
    s += `<text x="${L - 9}" y="${Y(y) + 5}" text-anchor="end">${fmt(y)}</text>`;
  }
  for (const x of steps(p.x)) s += `<text x="${X(x)}" y="${H - 9}" text-anchor="middle">${fmt(x)}</text>`;
  if (x0 < 0 && x1 > 0) s += `<path class="axis" d="M${X(0)} ${T}V${H - B}"/>`;
  for (const m of p.marks ?? []) s += `<path class="mark" d="M${X(m)} ${T}V${H - B}"/>`;
  for (const c of p.curves) {
    if (c.fill) s += `<path class="area" d="${line(c.fn)}L${X(x1)} ${Y(0)}L${X(x0)} ${Y(0)}Z"/>`;
    s += `<path class="curve${c.second ? ' second' : ''}" d="${line(c.fn)}"/>`;
  }
  const labelled = p.curves.filter((c) => c.label);
  labelled.forEach((c, i) => {
    const y = T + 20 + i * 24;
    s += `<path class="curve${c.second ? ' second' : ''}" d="M${L + 14} ${y - 5}h28"/>`;
    s += `<text class="key" x="${L + 50}" y="${y}">${c.label}</text>`;
  });
  return `<figure class="plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${p.title}">${s}</svg><figcaption>${p.title}</figcaption></figure>`;
}
