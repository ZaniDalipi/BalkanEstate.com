/** "What's included" on the account page: everything the account has, and nothing it does not have. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { otherLines } from '../domain/benefits';

vi.unmock('react-i18next');
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
const { PlanBenefits } = await import('../index');

const product = { listingsLimit: 3, savedSearchesLimit: 50, aiMessagesLimit: -1, aiInsightsLimit: 30, imageDescriptionLimit: 50, roomStyleLimit: 30, promotionCoupons: 0 };
const features = ['{savedSearchesLimit} saved searches', '3 insights per month', 'Unlimited AI chat', 'Price drop notifications', 'Ad-free browsing', '{teamMembersLimit} team members included'];
const show = () => render(<QueryClientProvider client={createTestQueryClient()}><PlanBenefits plan="Buyer Pro" features={features} product={product} /></QueryClientProvider>);
const cards = () => screen.getAllByRole('listitem').map(({ textContent }) => textContent);

describe("what's included in a plan", () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => { apiRequest.mockReset(); });

  it('shows what the account has, with what staff added, then the other lines of the plan', async () => {
    const line = (name: string, allowed: number) => ({ name, allowed, used: 0, left: allowed, renewsAt: null, proHelps: false, mayAsk: true, sharedBy: null, askedAt: null });
    apiRequest.mockResolvedValue({ data: [line('listings', 3), line('saved_searches', 57), line('ai_messages', -1), line('promotion_coupons', 0)] });
    show();
    expect(screen.getByTestId('benefits-loading')).toBeInTheDocument();
    expect(await screen.findByText('57')).toBeInTheDocument();
    expect(cards().slice(0, 3)).toEqual(['Listings3Post your own properties', 'Saved searches57Get alerts when a new property matches', expect.stringContaining('AI messagesUnlimited')]);
    expect(screen.getByText('Price drop notifications')).toBeInTheDocument();
    expect(screen.queryByText(/coupons/i)).toBeNull();
  });

  it("shows the plan's own numbers when the account's could not be read", async () => {
    apiRequest.mockRejectedValue(new Error('offline'));
    show();
    expect(await screen.findByText('AI room styles', undefined, { timeout: 4000 })).toBeInTheDocument();
    expect(cards()).toHaveLength(6 + 3);
  });

  it('leaves out the lines that only repeat an amount, typed or not', () => {
    expect(otherLines(features, product)).toEqual(['Price drop notifications', 'Ad-free browsing', '{teamMembersLimit} team members included']);
    expect(otherLines(['Priority support', 'Priority support'], null)).toEqual(['Priority support']);
  });
});
