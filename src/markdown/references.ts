import { defineHastPlugin } from 'satteri';
import { lineSvg } from '../lib/line';

const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

/**
 * Markdown plugin that places the signature line in a post: immediately
 * before the "References" heading, or at the end of the body if there is none.
 * A factory, so each document gets its own `placed` flag.
 */
export function referencesLine() {
  return () => {
    let placed = false;
    const line = { type: 'raw' as const, value: lineSvg('post') };

    return defineHastPlugin({
      name: 'references-line',
      element: {
        filter: HEADINGS,
        visit(node, ctx) {
          if (
            placed ||
            ctx.textContent(node).trim().toLowerCase() !== 'references'
          )
            return;
          ctx.insertBefore(node, line);
          placed = true;
        },
      },
      after(root, ctx) {
        if (!placed) ctx.appendChild(root, line);
      },
    });
  };
}
