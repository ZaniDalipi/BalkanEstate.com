import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { UnitCard } from './UnitCard';
import type { PublicUnit } from '../../../domain/types';

const unit = (over: Partial<PublicUnit> = {}) =>
  ({ id: 'u1', unitNumber: 'A-002', unitType: 'apartment', availability: 'available', listingIds: [], ...over }) as PublicUnit;

describe('UnitCard price', () => {
  it('says "By negotiation" when its listing is by negotiation', () => {
    render(<UnitCard unit={unit({ priceOnRequest: true, priceNegotiable: true })} slug="plaza" onOpen={vi.fn()} />);
    expect(screen.getByRole('button')).toHaveTextContent('unit.byNegotiation');
    expect(screen.getByRole('button')).not.toHaveTextContent('unit.priceOnRequest');
  });

  it('says "Price on request" when the price is simply withheld, and shows a price when there is one', () => {
    const { rerender } = render(<UnitCard unit={unit({ priceOnRequest: true })} slug="plaza" onOpen={vi.fn()} />);
    expect(screen.getByRole('button')).toHaveTextContent('unit.priceOnRequest');
    rerender(<UnitCard unit={unit({ price: 250000, currency: 'EUR' })} slug="plaza" onOpen={vi.fn()} />);
    expect(screen.getByRole('button')).not.toHaveTextContent('unit.priceOnRequest');
    expect(screen.getByRole('button')).toHaveTextContent('250');
  });
});
