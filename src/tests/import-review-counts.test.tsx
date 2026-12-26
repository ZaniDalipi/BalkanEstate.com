/**
 * Publishing imported drafts uses up the account's listings, so the
 * "x / y listings" shown on the create-listing form must follow at once.
 */

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockDispatch = vi.fn();
vi.mock('@/context/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: { subscription: { tier: 'free', status: 'active', activeListingsCount: 0 } } },
    dispatch: mockDispatch,
  }),
}));

const mockAccept = vi.fn();
const mockBulk = vi.fn();
vi.mock('@/src/features/listing-sources/api/importReviewApi', () => ({
  acceptImportDraft: (...a: unknown[]) => mockAccept(...a),
  bulkReviewImportDrafts: (...a: unknown[]) => mockBulk(...a),
}));

import { useImportReviewActions } from '@/src/features/listing-sources/hooks/useImportReview';

const setup = () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useImportReviewActions(), { wrapper }).result;
};

const countsBecome = (activeListingsCount: number) =>
  expect(mockDispatch).toHaveBeenCalledWith({
    type: 'UPDATE_USER',
    payload: { subscription: { tier: 'free', status: 'active', activeListingsCount } },
  });

beforeEach(() => vi.clearAllMocks());

describe('listing counts after publishing imported drafts', () => {
  it('follows a single publish', async () => {
    mockAccept.mockResolvedValue({ propertyId: 'p1', kind: 'new', updatedSubscription: { activeListingsCount: 1 } });
    const actions = setup();
    await act(async () => { await actions.current.accept.mutateAsync('d1'); });
    countsBecome(1);
  });

  it('follows a bulk publish', async () => {
    mockBulk.mockResolvedValue({ succeeded: ['a', 'b'], failed: [], updatedSubscription: { activeListingsCount: 2 } });
    const actions = setup();
    await act(async () => { await actions.current.bulk.mutateAsync({ ids: ['a', 'b'], action: 'accept' }); });
    countsBecome(2);
  });

  it('leaves the counts alone when nothing was published', async () => {
    mockBulk.mockResolvedValue({ succeeded: ['a'], failed: [] });
    const actions = setup();
    await act(async () => { await actions.current.bulk.mutateAsync({ ids: ['a'], action: 'reject' }); });
    expect(mockDispatch).not.toHaveBeenCalled();
  });
});
