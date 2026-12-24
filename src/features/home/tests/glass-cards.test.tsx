import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';

const create = vi.hoisted(() => vi.fn(() => ({ kill: vi.fn() })));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { create } }));
vi.mock('gsap', () => ({ gsap: { registerPlugin: vi.fn(), set: vi.fn(), utils: { interpolate: vi.fn() } } }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key) }) }));

import { StackedCards } from '../presentation/components/effects/glass-cards';

const property = { id: 'p1', address: 'Rruga 1', city: 'Vlorë', country: 'Albania', price: 100000, sqft: 80, imageUrl: '', propertyType: 'apartment' };

describe('StackedCards', () => {
  beforeEach(() => { create.mockClear(); });
  afterEach(() => { document.documentElement.classList.remove('is-webkit'); });

  it('shrinks each card that another one covers as the page scrolls', () => {
    render(<StackedCards properties={[property, { ...property, id: 'p2' }] as never} onPropertyClick={() => {}} />);
    // two cards: the first shrinks under the second, the last is never covered
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('leaves the scroll-scrubbed shrink and its layers out on Safari', () => {
    document.documentElement.classList.add('is-webkit');
    const { getAllByText } = render(<StackedCards properties={[property, { ...property, id: 'p2' }] as never} onPropertyClick={() => {}} />);
    expect(create).not.toHaveBeenCalled();
    expect(getAllByText('Rruga 1').length).toBeGreaterThan(0);
  });
});
