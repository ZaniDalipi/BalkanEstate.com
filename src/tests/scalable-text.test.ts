import { describe, it, expect } from 'vitest';
import postcss from 'postcss';
import { scalableText, toScalableSize } from '../../config/scalableText';

const run = (css: string) => postcss([scalableText()]).process(css, { from: undefined }).css;

describe('scalable text', () => {
  it('keeps the designed px size as the minimum and grows with the root', () => {
    expect(toScalableSize('11px')).toBe('max(11px, 0.6875rem)');
    expect(toScalableSize('12.5px')).toBe('max(12.5px, 0.78125rem)');
  });

  it('leaves sizes that already scale, or are zero, alone', () => {
    for (const value of ['1rem', 'var(--text-sm)', 'clamp(1rem, 4vw, 2rem)', '0px', '1.5']) {
      expect(toScalableSize(value)).toBeNull();
    }
  });

  it('rewrites font sizes and line heights only', () => {
    expect(run('.a { font-size: 10px; line-height: 14px; width: 10px }')).toBe(
      '.a { font-size: max(10px, 0.625rem); line-height: max(14px, 0.875rem); width: 10px }',
    );
  });

  it('reaches rules inside media queries and keeps !important', () => {
    expect(run('@media (max-width: 767px) { .a { font-size: 16px !important } }')).toBe(
      '@media (max-width: 767px) { .a { font-size: max(16px, 1rem) !important } }',
    );
  });

  it('leaves map popups alone', () => {
    const css = '.leaflet-popup-content { font-size: 13px }';
    expect(run(css)).toBe(css);
  });
});
