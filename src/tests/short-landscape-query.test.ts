/**
 * The `landscape:` variant (src/index.css) and SHORT_LANDSCAPE_QUERY must stay
 * the same query, and must not match a portrait phone whose keyboard is open
 * (viewport ~430×400), or the login form flips into two columns.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SHORT_LANDSCAPE_QUERY } from '@/src/shared/hooks/useMediaQuery';

describe('SHORT_LANDSCAPE_QUERY', () => {
    it('matches the landscape: Tailwind variant', () => {
        const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8');
        expect(css).toContain(`@custom-variant landscape (@media ${SHORT_LANDSCAPE_QUERY});`);
    });

    it('requires a sideways-phone width, so an open keyboard does not count', () => {
        expect(SHORT_LANDSCAPE_QUERY).toContain('(min-width: 568px)');
    });
});
