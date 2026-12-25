import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UserTwoStep } from '@/src/features/admin/components/roles/UserTwoStep';
import TwoStepSection from './TwoStepSection';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (_key: string, fallback: string, values: Record<string, unknown> = {}) => fallback.replace(/{{(\w+)}}/g, (_, name: string) => String(values[name])),
    i18n: { language: 'en' },
  }),
}));
const app = { logout: vi.fn() };
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));
const api = vi.hoisted(() => ({ getTwoStepStatus: vi.fn(), renewRecoveryCodes: vi.fn(), replaceApp: vi.fn() }));
vi.mock('./twoStepApi', () => api);
const adminApi = vi.hoisted(() => ({ getUserTwoStep: vi.fn(), resetUserTwoStep: vi.fn() }));
vi.mock('@/src/features/admin/api/userTwoStepApi', () => adminApi);

const show = (what: React.ReactElement): void => {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{what}</QueryClientProvider>);
};
const button = (name: string): HTMLElement => { const all = screen.getAllByRole('button', { name }); return all[all.length - 1]; };
const sendCode = (submit: string): void => {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '123456' } });
  fireEvent.click(button(submit));
};

describe('Two-step sign-in in the account', () => {
  beforeEach(() => {
    [...Object.values(api), ...Object.values(adminApi), app.logout].forEach((mock) => mock.mockReset());
    api.getTwoStepStatus.mockResolvedValue({ enabled: true, since: '2026-12-01T10:00:00Z', recoveryCodesLeft: 2 });
  });

  it('shows how many recovery codes are left and makes new ones', async () => {
    api.renewRecoveryCodes.mockResolvedValue(['AAAA-BBBB-CCCC']);
    show(<TwoStepSection />);
    expect(screen.getByTestId('two-step-loading')).toBeTruthy();
    expect(await screen.findByText('Recovery codes left: 2')).toBeTruthy();
    fireEvent.click(button('Make new recovery codes'));
    sendCode('Make new recovery codes');
    expect(await screen.findByText('AAAA-BBBB-CCCC')).toBeTruthy();
    expect(api.renewRecoveryCodes.mock.calls[0][0]).toBe('123456');
  });

  it('signs out to connect a new phone', async () => {
    api.replaceApp.mockResolvedValue({ removed: true });
    show(<TwoStepSection />);
    fireEvent.click(await screen.findByRole('button', { name: 'Move to a new phone' }));
    sendCode('Move to a new phone');
    await waitFor(() => expect(app.logout).toHaveBeenCalled());
    expect(api.replaceApp).toHaveBeenCalledWith('123456');
  });
});

describe('Two-step sign-in of another admin', () => {
  it('can be reset by whom the server allows', async () => {
    adminApi.getUserTwoStep.mockResolvedValueOnce({ enabled: true, mayReset: true }).mockResolvedValue({ enabled: false, mayReset: false });
    adminApi.resetUserTwoStep.mockResolvedValue({ removed: true });
    show(<UserTwoStep userId="u1" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reset two-step sign-in' }));
    sendCode('Reset two-step sign-in');
    expect(await screen.findByText('Not set up yet; asked for at the next sign-in')).toBeTruthy();
    expect(adminApi.resetUserTwoStep).toHaveBeenCalledWith('u1', '123456');
  });

  it('offers no reset to others', async () => {
    adminApi.getUserTwoStep.mockResolvedValue({ enabled: true, mayReset: false });
    show(<UserTwoStep userId="u1" />);
    expect(await screen.findByText('Set up')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
