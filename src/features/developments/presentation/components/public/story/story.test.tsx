import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Development, PublicUnit } from '../../../../domain/types';
import { residenceFigures, unitMix } from '../../../../domain/residenceStory';
import { ACCENT, AccentTitle } from './AccentTitle';
import { ResidenceFigures } from './ResidenceFigures';
import { UnitMix } from './UnitMix';
import { ProjectDetails } from './ProjectDetails';
import { SectionNav } from './SectionNav';

vi.mock('react-i18next', async () => (await import('../explorer/__tests__/i18nMock')).default);
const motion = vi.hoisted(() => ({ reduced: true }));
vi.mock('framer-motion', async (orig) => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => motion.reduced }));

const unit = (over: Partial<PublicUnit>): PublicUnit =>
  ({ id: Math.random().toString(36), unitType: 'apartment', availability: 'available', listingIds: [], ...over }) as PublicUnit;
const units = [
  unit({ beds: 1, totalArea: 48, price: 72000, pricePerSqm: 1500 }),
  unit({ beds: 2, totalArea: 81, price: 310000, availability: 'sold' }),
  unit({ beds: 2, totalArea: 77, price: 150000 }),
];
const development = {
  id: 'd', name: 'East Gate', slug: 'east-gate', city: 'Skopje', country: 'MK', address: 'Ilindenska 4',
  category: 'apartment_building', constructionStatus: 'under_construction', amenities: [], website: 'https://eastgate.mk',
  builder: { name: 'Balkan Build' },
} as unknown as Development;

beforeEach(() => {
  motion.reduced = true;
});
afterEach(() => vi.useRealTimers());

describe('AccentTitle', () => {
  it('sets the highlighted words apart inside the heading, wherever the language puts them', () => {
    render(<AccentTitle id="t" text={`Life in ${ACCENT}, today`} accent="Skopje" />);
    const heading = screen.getByRole('heading', { name: 'Life in Skopje, today' });
    expect(within(heading).getByText('Skopje').tagName).toBe('EM');
  });
});

describe('ResidenceFigures', () => {
  it('shows the whole starting price, wrapping instead of cutting it off', () => {
    render(<ResidenceFigures figures={residenceFigures(units, [{ totalFloors: 9 }])} />);
    const list = screen.getByRole('list', { name: 'The residence in numbers' });
    const price = within(list).getByText((text) => text.startsWith('72.000'));
    expect(price.className).not.toMatch(/\btruncate\b/);
    expect(price.className).toMatch(/break-words/);
    expect(within(list).getByText('Available now').parentElement).toHaveTextContent('2');
    expect(within(list).getByText('Sizes').parentElement).toHaveTextContent('48–81m²');
  });

  it('counts a figure up once it scrolls into view', () => {
    motion.reduced = false;
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    type Callback = (entries: Array<{ isIntersecting: boolean; target?: Element }>) => void;
    const callbacks: Callback[] = [];
    const fire = (entries: Array<{ isIntersecting: boolean }>) => callbacks.forEach((cb) => cb(entries));
    const original = window.IntersectionObserver;
    window.IntersectionObserver = class {
      constructor(cb: Callback) {
        callbacks.push(cb);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    } as unknown as typeof IntersectionObserver;
    try {
      render(<ResidenceFigures figures={{ ...residenceFigures(units, []), homes: 120 }} />);
      const homes = screen.getByText('Homes').parentElement as HTMLElement;
      expect(homes).toHaveTextContent(/^Homes0$/);
      act(() => fire([{ isIntersecting: true }]));
      act(() => vi.advanceTimersByTime(2000));
      expect(homes).toHaveTextContent(/^Homes120$/);
    } finally {
      window.IntersectionObserver = original;
    }
  });
});

describe('UnitMix', () => {
  it('shows each bedroom count with its sizes, price and what is left, and opens those homes', () => {
    const onPick = vi.fn();
    render(<UnitMix index="02" rows={unitMix(units)} onPick={onPick} />);
    const two = screen.getByRole('button', { name: /^2 Bedrooms/ });
    expect(two).toHaveTextContent('77–81 m²');
    expect(two).toHaveTextContent('150.000');
    expect(two).toHaveTextContent('1 of 2 available');
    fireEvent.click(two);
    expect(onPick).toHaveBeenCalledWith(2);
  });

  it('is left out when no home says how many bedrooms it has', () => {
    const { container } = render(<UnitMix index="02" rows={[]} onPick={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ProjectDetails', () => {
  it('lists what the residence says about itself, and marks the current construction stage', () => {
    render(<ProjectDetails index="03" development={development} buildings={[]} figures={residenceFigures(units, [])} />);
    const row = (label: string) => screen.getByText(label).nextElementSibling;
    expect(row('Developer')).toHaveTextContent('Balkan Build');
    expect(row('Address')).toHaveTextContent('Ilindenska 4, Skopje, MK');
    expect(row('Price per m² from')).toHaveTextContent('1.500');
    expect(within(row('Website') as HTMLElement).getByRole('link')).toHaveAttribute('href', 'https://eastgate.mk/');
    expect(screen.queryByText('Underground levels')).not.toBeInTheDocument();
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Current stage');
  });
});

describe('SectionNav', () => {
  it('goes to the section asked for', () => {
    const onSection = vi.fn();
    render(<SectionNav sections={[{ id: 'overview', label: 'Overview' }, { id: 'units', label: 'Available homes' }]} onSection={onSection} />);
    fireEvent.click(screen.getByRole('button', { name: 'Available homes' }));
    expect(onSection).toHaveBeenCalledWith('units');
  });
});
