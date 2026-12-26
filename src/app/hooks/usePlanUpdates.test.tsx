import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { usePlanUpdates } from './usePlanUpdates';

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), send: null as null | ((data: unknown) => void), stop: vi.fn() }));
vi.mock('@/src/shared/api', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('@/services/socketService', () => ({
  socketService: { onUserUpdate: (handler: (data: unknown) => void) => { mocks.send = handler; return mocks.stop; } },
}));

beforeEach(() => { mocks.apiRequest.mockReset(); mocks.stop.mockReset(); mocks.send = null; });

describe('usePlanUpdates', () => {
  it('reads the account again and clears an ended plan', async () => {
    mocks.apiRequest.mockResolvedValue({ user: { isSubscribed: false } });
    const [onChange, onPage] = [vi.fn(), vi.fn()];
    window.addEventListener('subscriptionUpdated', onPage);
    renderHook(() => usePlanUpdates('u1', onChange));
    mocks.send?.({ type: 'plan-changed' });
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls[0][0]).toMatchObject({ isSubscribed: false, subscriptionPlan: undefined });
    expect('subscriptionPlan' in onChange.mock.calls[0][0]).toBe(true);
    expect(onPage).toHaveBeenCalled();
    window.removeEventListener('subscriptionUpdated', onPage);
  });

  it('ignores other news, survives a failure and stops with the page', async () => {
    mocks.apiRequest.mockRejectedValue(new Error('offline'));
    const onChange = vi.fn();
    const { unmount } = renderHook(() => usePlanUpdates('u1', onChange));
    mocks.send?.({ type: 'agency-joined' });
    expect(mocks.apiRequest).not.toHaveBeenCalled();
    mocks.send?.({ type: 'plan-changed' });
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalled());
    expect(onChange).not.toHaveBeenCalled();
    unmount();
    expect(mocks.stop).toHaveBeenCalled();
  });
});
