import { gelu } from './plots.mjs';

// The stretch of the GELU curve drawn on the home page and share cards.
// Fractions run 0 to 1 from the left and from the top.
export const range = { x0: -4.5, x1: 3, y0: -1.15, y1: 3.3 };

export const across = (x) => (x - range.x0) / (range.x1 - range.x0);
export const down = (x) => 1 - (gelu(x) - range.y0) / (range.y1 - range.y0);

export function heroPaths(w, h) {
  const line = Array.from({ length: 121 }, (_, i) => range.x0 + (i / 120) * (range.x1 - range.x0))
    .map((x, i) => `${i ? 'L' : 'M'}${(across(x) * w).toFixed(1)} ${(down(x) * h).toFixed(1)}`)
    .join('');
  return { line, area: `${line}V${h}H0Z` };
}
