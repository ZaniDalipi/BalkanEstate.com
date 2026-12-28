/** The listing numbers of a plan that staff can change. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Product } from '../api/adminApi';
import { PlanListingFields } from './PlanListingFields';

const show = (product: Partial<Product>) => {
  const onNumber = vi.fn();
  const view = render(<PlanListingFields product={product as Product} onNumber={onNumber} />);
  return { onNumber, fields: screen.getAllByRole('spinbutton').map((field) => field.id.split('-').pop()), view };
};

describe('PlanListingFields', () => {
  it.each([
    ['free_tier', ['listingsLimit']],
    ['buyer_pro_monthly', ['listingsLimit']],
    ['pro_monthly', ['listingsLimit', 'agencyListings', 'privateListings']],
    ['pro_yearly', ['listingsLimit', 'privateListings']],
    ['seller_enterprise_yearly', ['listingsLimit', 'privateListings']],
  ])('%s has the numbers that count for it', (productId, expected) => {
    expect(show({ productId, listingsLimit: 3 }).fields).toEqual(expected);
  });

  it('a plan from before these numbers shows an empty field that can be filled in', () => {
    const { onNumber } = show({ productId: 'pro_yearly', listingsLimit: 250 });
    const field = screen.getAllByRole('spinbutton')[1];
    expect(field).toHaveValue(null);
    fireEvent.change(field, { target: { value: '35' } });
    expect(onNumber).toHaveBeenCalledWith('privateListings', '35', 0);
  });
});
