import { describe, expect, it } from 'vitest';
import { replacePlaceholders } from './featurePlaceholders';
import { numbersToPlaceholders, syncProductNumbers } from './syncProductNumbers';
import { yearlySaving } from '@/src/features/pricing/domain/yearlySaving';
import { missingFor } from '@/src/features/seller/domain/switchRole';
import { UserRole } from '@/types';

const plan = { listingsLimit: 500, billingPeriod: 'yearly', savedSearchesLimit: 50, aiMessagesLimit: -1, aiInsightsLimit: 30, imageDescriptionLimit: 90, roomStyleLimit: 50, promotionCoupons: 3, highlightedCoupons: 2, premiumCoupons: 1, featuredCoupons: 0 };

describe('numbers in plan texts', () => {
  it('show what the database says, whatever was typed', () => {
    expect(syncProductNumbers('3 saved searches', plan)).toBe('50 saved searches');
    expect(syncProductNumbers('3 saved searches', { savedSearchesLimit: -1 })).toBe('Unlimited saved searches');
    expect(syncProductNumbers('20 AI messages per month', plan)).toBe('Unlimited AI messages per month');
    expect(syncProductNumbers('9 promotion coupons (1 highlighted + 1 premium + 1 featured)', plan)).toBe('3 promotion coupons (2 highlighted + 1 premium)');
  });

  it('are saved as placeholders, which then give the same text', () => {
    for (const text of ['3 saved searches', '20 AI messages per month', '12 insights per month', '7 room styles']) {
      const saved = numbersToPlaceholders(text, plan);
      expect(saved).toMatch(/^\{\w+\} /);
      expect(replacePlaceholders(saved, plan)).toBe(syncProductNumbers(text, plan));
    }
    expect(numbersToPlaceholders('Priority support', plan)).toBe('Priority support');
    expect(numbersToPlaceholders('{savedSearchesLimit} saved searches', plan)).toBe('{savedSearchesLimit} saved searches');
  });

  it('say what a year saves', () => {
    expect([yearlySaving(25, 200), yearlySaving(25, 300), yearlySaving(25, 400), yearlySaving(0, 100)]).toEqual([33, 0, 0, 0]);
  });
});

describe('what is missing to change the role', () => {
  it('asks a seller for a phone number and an agent for both', () => {
    expect(missingFor(UserRole.PRIVATE_SELLER, { phone: '+38970111222' })).toBe('nothing');
    expect(missingFor(UserRole.PRIVATE_SELLER, { phone: '' })).toBe('phone');
    expect(missingFor(UserRole.AGENT, { phone: '+38970111222' })).toBe('agent-details');
    expect(missingFor(UserRole.AGENT, { phone: '+38970111222', licenseNumber: 'L1' })).toBe('nothing');
  });
});
