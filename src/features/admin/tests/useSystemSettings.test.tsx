/**
 * The system settings form over the settings query: a reload (e.g. when the
 * admin comes back to the tab) keeps what is being typed and updates the
 * rest; a reset replaces the fields it returns.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const api = vi.hoisted(() => ({
  getSystemSettings: vi.fn(), verifyPassword: vi.fn(), saveSystemSettings: vi.fn(), resetSystemSettings: vi.fn(),
}));
vi.mock('@/src/features/admin/data/systemSettingsApi', () => api);

import { useSystemSettings } from '@/src/features/admin/presentation/components/settings/useSystemSettings';
import { adminKeys } from '@/src/features/admin/data/adminKeys';

describe('useSystemSettings', () => {
  it('a reload keeps the edits and updates the other fields; reset replaces what it returns', async () => {
    api.getSystemSettings.mockResolvedValueOnce({ settings: { siteName: 'A', contactEmail: 'a@example.test' } })
      .mockResolvedValueOnce({ settings: { siteName: 'B', contactEmail: 'b@example.test' } });
    api.verifyPassword.mockResolvedValue({});
    api.resetSystemSettings.mockResolvedValue({ settings: { siteName: 'Reset' } });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSystemSettings(), { wrapper });
    await waitFor(() => expect(result.current.settings.siteName).toBe('A'));

    act(() => result.current.handleInputChange('siteName', 'Typed'));
    await act(() => client.invalidateQueries({ queryKey: adminKeys.systemSettings() }));
    await waitFor(() => expect(result.current.settings.contactEmail).toBe('b@example.test'));
    expect(result.current.settings.siteName).toBe('Typed');

    act(() => result.current.requestPasswordConfirmation('reset'));
    act(() => result.current.changePassword('secret'));
    await act(() => result.current.verifyPasswordAndExecute());
    expect([result.current.settings.siteName, result.current.settings.contactEmail]).toEqual(['Reset', 'b@example.test']);
  });
});
