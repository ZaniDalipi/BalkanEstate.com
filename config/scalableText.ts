import type { Plugin } from 'postcss';

/** The browser's stock default text size, which our px sizes were designed against. */
const DEFAULT_FONT_PX = 16;

const PX_VALUE = /^(\d*\.?\d+)px$/;

/**
 * `11px` → `max(11px, 0.6875rem)`: the designed size, growing with the page's
 * root size when someone uses larger text, and never smaller than designed.
 * Null for anything that isn't a plain px size.
 */
export function toScalableSize(value: string): string | null {
  const px = Number(PX_VALUE.exec(value.trim())?.[1]);
  if (!px) return null;
  return `max(${px}px, ${Number((px / DEFAULT_FONT_PX).toFixed(5))}rem)`;
}

/**
 * PostCSS plugin: every px font size (`text-[11px]` and hand-written CSS)
 * follows the visitor's text size, as the rem-based classes already do.
 * Line heights go with them so larger lines don't overlap. Map popups keep
 * their sizes: Leaflet boxes are laid out in fixed px.
 */
export function scalableText(): Plugin {
  return {
    postcssPlugin: 'scalable-text',
    Once(root) {
      root.walkRules((rule) => {
        if (rule.selector.includes('.leaflet-')) return;
        rule.each((node) => {
          if (node.type !== 'decl' || !/^(font-size|line-height)$/.test(node.prop)) return;
          node.value = toScalableSize(node.value) ?? node.value;
        });
      });
    },
  };
}
