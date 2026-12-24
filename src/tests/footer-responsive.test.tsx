import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Footer from '@/src/shared/components/layout/Footer';

vi.mock('@/src/shared/components/layout/FooterCityscape', () => ({ default: () => <div data-testid="cityscape" /> }));

/** Every responsive class on the element and its descendants. */
const responsiveClasses = (root: Element) =>
    [root, ...root.querySelectorAll('*')]
        .flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/))
        .filter((c) => /^(?:@?[a-z0-9]+):/.test(c) && !/^(?:hover|group-hover|focus|active|via|from|to):/.test(c));

describe('Footer layout follows its own width', () => {
    it('is a size container and uses only container-query breakpoints', () => {
        const { container } = render(<Footer contained />);
        const footer = container.querySelector('footer')!;
        expect(footer.className).toContain('@container');
        // A viewport breakpoint (sm:, md:, lg:, xl:) would lay the footer out for the
        // window, not for the narrow panel it sits in beside the map.
        const viewport = responsiveClasses(footer).filter((c) => /^(?:sm|md|lg|xl|2xl):/.test(c));
        expect(viewport).toEqual([]);
    });

    it('still renders every section and country link', () => {
        render(<Footer contained />);
        // The test i18n mock returns keys.
        for (const key of ['sections.forBuyers', 'sections.forSellers', 'sections.contact', 'sections.countriesWeServe']) {
            expect(screen.getByRole('heading', { name: key })).toBeInTheDocument();
        }
        for (const country of ['Albania', 'N. Macedonia', 'Serbia']) {
            expect(screen.getByRole('link', { name: new RegExp(country) })).toHaveAttribute('href');
        }
        expect(screen.getByRole('link', { name: 'legal.privacyPolicy' })).toHaveAttribute('href');
    });

    it('stretches to the full window only when not contained', () => {
        const { container, rerender } = render(<Footer />);
        expect(container.querySelector('footer')!.style.width).toBe('100vw');
        rerender(<Footer contained />);
        expect(container.querySelector('footer')!.style.width).toBe('');
    });
});
