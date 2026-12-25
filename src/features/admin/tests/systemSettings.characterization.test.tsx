/**
 * Characterization of the admin System settings page before its split: each
 * tab's markup (snapshots), the load, and the password-confirmed save and
 * reset. The test i18n setup renders translation keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const api = vi.hoisted(() => ({
  getSystemSettings: vi.fn(),
  verifyPassword: vi.fn(),
  saveSystemSettings: vi.fn(),
  resetSystemSettings: vi.fn(),
}));
vi.mock('@/src/features/admin/data/systemSettingsApi', () => api);
vi.mock('@/src/features/admin/presentation/components/settings/AdminAlertEmailsCard', () => ({
  AdminAlertEmailsCard: () => <div data-testid="alert-emails" />,
}));

import SystemSettings from '@/src/features/admin/presentation/components/SystemSettings';

// The settings load is a query: each render gets its own cache, without retries.
const render = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};

const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
  api.getSystemSettings.mockResolvedValue({ settings: { siteName: 'Balkan Test', contactEmail: 'ops@example.test' } });
  api.verifyPassword.mockResolvedValue({});
  api.saveSystemSettings.mockResolvedValue({});
  api.resetSystemSettings.mockResolvedValue({ settings: { siteName: 'Reset Name' } });
});
afterEach(() => vi.clearAllMocks());

const open = async () => {
  const view = render(<SystemSettings />);
  expect(screen.getByText('admin:settings.loading')).toBeTruthy();
  await screen.findByText('admin:settings.title');
  return view;
};

describe('SystemSettings (characterization)', () => {
  it.each([
    ['general', 'admin:settings.generalTab'],
    ['email', 'admin:settings.emailTab'],
    ['security', 'admin:settings.securityTab'],
    ['notifications', 'admin:settings.notificationsTab'],
    ['pricing', 'admin:settings.pricingTab'],
  ])('the %s tab', async (_id, label) => {
    const { container } = await open();
    fireEvent.click(screen.getByText(label));
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('loads the saved settings over the defaults, and keeps the defaults when loading fails', async () => {
    await open();
    expect(screen.getByDisplayValue('Balkan Test')).toBeTruthy();
    api.getSystemSettings.mockRejectedValueOnce(new Error('down'));
    const second = render(<SystemSettings />);
    await screen.findAllByText('admin:settings.title');
    expect(second.container.innerHTML).not.toContain('Balkan Test');
  });

  it('save: asks for the password, checks it, then saves the edited settings', async () => {
    await open();
    fireEvent.change(screen.getByDisplayValue('Balkan Test'), { target: { value: 'Renamed' } });
    fireEvent.click(screen.getByText('admin:settings.saveChanges'));
    expect(screen.getByText('admin:settings.confirmPassword')).toBeTruthy();
    fireEvent.click(screen.getByText('admin:settings.confirm'));
    expect(screen.getByText('admin:settings.passwordRequired')).toBeTruthy();
    expect(api.verifyPassword).not.toHaveBeenCalled();

    api.verifyPassword.mockRejectedValueOnce(new Error('401'));
    fireEvent.change(screen.getByPlaceholderText('admin:settings.enterPassword'), { target: { value: 'wrong' } });
    expect(screen.queryByText('admin:settings.passwordRequired')).toBeNull();
    fireEvent.click(screen.getByText('admin:settings.confirm'));
    await screen.findByText('admin:settings.incorrectPassword');

    fireEvent.change(screen.getByPlaceholderText('admin:settings.enterPassword'), { target: { value: 'right' } });
    fireEvent.keyDown(screen.getByPlaceholderText('admin:settings.enterPassword'), { key: 'Enter' });
    await screen.findByText('admin:settings.savedSuccess');
    expect(api.verifyPassword).toHaveBeenLastCalledWith('right');
    expect(api.saveSystemSettings.mock.calls[0][0]).toMatchObject({ siteName: 'Renamed', contactEmail: 'ops@example.test' });
    expect(screen.queryByText('admin:settings.confirmPassword')).toBeNull();
  });

  it('save failure and the message clearing after 5 s', async () => {
    await open();
    vi.useFakeTimers();
    try {
      api.saveSystemSettings.mockRejectedValueOnce(new Error('500'));
      fireEvent.click(screen.getByText('admin:settings.saveChanges'));
      fireEvent.change(screen.getByPlaceholderText('admin:settings.enterPassword'), { target: { value: 'pw' } });
      fireEvent.click(screen.getByText('admin:settings.confirm'));
      await flush(); await flush();
      expect(screen.getByText('admin:settings.savedError')).toBeTruthy();
      act(() => { vi.advanceTimersByTime(5000); });
      expect(screen.queryByText('admin:settings.savedError')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reset: confirmed by password, then the server defaults are shown', async () => {
    await open();
    fireEvent.click(screen.getByText('admin:settings.reset'));
    fireEvent.change(screen.getByPlaceholderText('admin:settings.enterPassword'), { target: { value: 'pw' } });
    fireEvent.click(screen.getByText('admin:settings.confirm'));
    await screen.findByText('admin:settings.resetSuccess');
    expect(api.resetSystemSettings).toHaveBeenCalledTimes(1);
    expect(api.saveSystemSettings).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('Reset Name')).toBeTruthy();
  });

  it('cancel closes the password window without a request', async () => {
    await open();
    fireEvent.click(screen.getByText('admin:settings.saveChanges'));
    fireEvent.click(screen.getByText('admin:confirmations.cancel'));
    expect(screen.queryByText('admin:settings.confirmPassword')).toBeNull();
    expect(api.verifyPassword).not.toHaveBeenCalled();
  });
});
