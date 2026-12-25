import { plotSvg } from './plots.mjs';

const NOTES = {
  note: 'Note', info: 'Note', tip: 'Tip', example: 'Example',
  question: 'Question', abstract: 'In detail', warning: 'Warning',
};

const walk = (node, fn) => {
  node.children?.forEach((child, i) => {
    walk(child, fn);
    fn(child, i, node);
  });
};

/**
 * Turns the custom blocks used in posts into HTML:
 *   :::note[Title] … :::      a callout (any key of NOTES)
 *   :::details[Title] … :::   a collapsed section
 *   ::plot{name="gelu"}       a figure from plots.mjs
 */
export function remarkBlocks() {
  return (tree, file) => {
    walk(tree, (node, i, parent) => {
      if (node.type === 'leafDirective' && node.name === 'plot') {
        parent.children[i] = { type: 'html', value: plotSvg(node.attributes?.name) };
      } else if (node.type === 'containerDirective') {
        const details = node.name === 'details';
        if (!details && !(node.name in NOTES)) file.fail(`Unknown block ":::${node.name}"`, node);
        const first = node.children[0];
        const label = first?.data?.directiveLabel
          ? node.children.shift().children
          : [{ type: 'text', value: details ? 'Details' : NOTES[node.name] }];
        node.children.unshift({
          type: 'paragraph',
          data: { hName: details ? 'summary' : 'p', hProperties: { className: ['block-title'] } },
          children: label,
        });
        node.data = {
          hName: details ? 'details' : 'aside',
          hProperties: { className: ['block', `block-${node.name}`] },
        };
      } else if (node.type === 'textDirective' || node.type === 'leafDirective') {
        // Ordinary prose that happens to contain a colon, such as "ratio:one". Keep it as written.
        const { start, end } = node.position;
        parent.children[i] = { type: 'text', value: String(file.value).slice(start.offset, end.offset) };
      }
    });
  };
}
