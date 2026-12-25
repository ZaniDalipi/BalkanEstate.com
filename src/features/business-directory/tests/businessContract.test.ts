/**
 * The directory's value lists are the API contract's own
 * (`backend/src/contracts/business.ts`), the lists the backend's schema enforces.
 */
import { describe, expect, it } from 'vitest';
import * as contract from '@/backend/src/contracts/business';
import {
  BUSINESS_CATEGORIES, LISTING_TYPES, PAYMENT_METHODS, PRICE_RANGES,
} from '@/src/shared/types/businessListing.types';

describe('business listing types come from the API contract', () => {
  it('uses the contract lists under their usual names', () => {
    expect(BUSINESS_CATEGORIES).toBe(contract.BUSINESS_CATEGORIES);
    expect(LISTING_TYPES).toBe(contract.BUSINESS_LISTING_TYPES);
    expect(PRICE_RANGES).toBe(contract.BUSINESS_PRICE_RANGES);
    expect(PAYMENT_METHODS).toBe(contract.BUSINESS_PAYMENT_METHODS);
  });
});
