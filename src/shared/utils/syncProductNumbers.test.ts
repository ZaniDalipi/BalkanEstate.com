import { describe, it, expect } from 'vitest';
import { syncProductNumbers } from './syncProductNumbers';
import { replacePlaceholders, translateFeature } from './featurePlaceholders';

describe('syncProductNumbers', () => {
  it('replaces stale listing counts with the product limit, for the period the plan is sold for', () => {
    const yearly = { listingsLimit: 500, billingPeriod: 'yearly' };
    expect(syncProductNumbers('Best deal for committed sellers - 250 listings per year!', yearly))
      .toBe('Best deal for committed sellers - 500 listings per year!');
    expect(syncProductNumbers('250 Listings/Month', yearly)).toBe('500 Listings per year');
    expect(syncProductNumbers('20 listings per year', { listingsLimit: 30, billingPeriod: 'monthly' })).toBe('30 listings per month');
    expect(syncProductNumbers('750 listings (expandable)', { listingsLimit: 5000 }))
      .toBe('5,000 listings (expandable)');
    expect(syncProductNumbers('20 private listings per month', { listingsLimit: 30 })).toBe('30 private listings per month');
    expect(syncProductNumbers('30 active listings per month', { listingsLimit: -1 }))
      .toBe('Unlimited active listings per month');
  });

  it('syncs coupons, their breakdown, team members and insights', () => {
    const product = { promotionCoupons: 4, premiumCoupons: 0, highlightedCoupons: 3, featuredCoupons: 1 };
    expect(syncProductNumbers('3 promotion coupons/month (2 highlighted + 1 premium)', product))
      .toBe('4 promotion coupons/month (3 highlighted)');
    expect(syncProductNumbers('5 team members included', { teamMembersLimit: 8 })).toBe('8 team members included');
    expect(syncProductNumbers('20 insights per month', { aiInsightsLimit: -1 })).toBe('Unlimited insights per month');
    expect(syncProductNumbers('5 Agent Invitation Coupons', { agentCoupons: 7 })).toBe('7 Agent Invitation Coupons');
  });

  it('leaves text alone when the product has no number for it', () => {
    const text = '250 listings per year, 3 promo coupons (2 highlighted + 1 premium)';
    expect(syncProductNumbers(text, { listingsLimit: 0 })).toBe(text);
    expect(syncProductNumbers(text, {})).toBe(text);
  });

  it('is applied wherever product placeholders are filled in', () => {
    expect(replacePlaceholders('{listingsLimit} listings per year', { listingsLimit: 500, billingPeriod: 'yearly' }))
      .toBe('500 listings per year');
  });

  it('translates the lines of the plans we sell', () => {
    const t = (key: string, values?: Record<string, string>) => `${key.split('.').pop()} ${values?.count ?? ''}`.trim();
    expect(translateFeature('5,000 listings per year, shared by the team (expandable)', t)).toBe('teamListingsPerYear 5,000');
    expect(translateFeature('30 private listings per month', t)).toBe('privateListingsPerMonth 30');
    expect(translateFeature('50 saved searches', t)).toBe('savedSearchesCount 50');
    expect(translateFeature('30 insights per month', t)).toBe('limitedAiInsights 30');
    expect(translateFeature('30 insights per month for each agent', t)).toBe('teamInsightsPerMonth 30');
  });

  it('still translates an unlimited insights line', () => {
    const t = (key: string) => key.split('.').pop();
    expect(translateFeature('Unlimited insights per month', t)).toBe('unlimitedAiInsights');
  });
});
