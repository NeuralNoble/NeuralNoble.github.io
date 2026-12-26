/**
 * Wraps an image in a <figure>, and when the paragraph right after it holds
 * only italic text, turns that paragraph into the image's <figcaption>:
 *
 *   ![Alt text](/blog/assets/post/figure.jpg)
 *
 *   *The caption.*
 */
const isBlank = (n) => n.type === 'text' && !n.value.trim();
const only = (p) => p?.type === 'element' && p.tagName === 'p' && p.children.filter((c) => !isBlank(c));
const imageOf = (p) => {
  const kids = only(p);
  return kids?.length === 1 && kids[0].tagName === 'img' ? kids[0] : null;
};
const captionOf = (p) => {
  const kids = only(p);
  return kids?.length === 1 && kids[0].tagName === 'em' ? kids : null;
};

export function rehypeFigures() {
  const visit = (node) => {
    if (!node.children) return;
    const out = [];
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      const img = imageOf(child);
      if (!img) { visit(child); out.push(child); continue; }
      const figure = { type: 'element', tagName: 'figure', properties: { className: ['image'] }, children: [img] };
      let j = i + 1;
      while (j < node.children.length && isBlank(node.children[j])) j++;
      const caption = captionOf(node.children[j]);
      if (caption) {
        figure.children.push({ type: 'element', tagName: 'figcaption', properties: {}, children: caption });
        i = j;
      }
      out.push(figure);
    }
    node.children = out;
  };
  return visit;
}
