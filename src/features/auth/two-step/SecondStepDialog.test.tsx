import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SecondStep from './SecondStepDialog';
import { useSecondStepStore } from './pendingSecondStep';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (_key: string, fallback: string, values: Record<string, unknown> = {}) => fallback.replace(/{{(\w+)}}/g, (_, name: string) => String(values[name])),
  }),
}));
const app = { dispatch: vi.fn(), completeSignIn: vi.fn() };
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));
const api = vi.hoisted(() => ({ startSetup: vi.fn(), confirmSetup: vi.fn(), verifyCode: vi.fn() }));
vi.mock('./twoStepApi', () => api);
vi.mock('qrcode', () => ({ default: { toDataURL: async () => 'data:image/png;base64,AAAA' } }));

const USER = { id: 'admin-1' };
const refusal = (code: string, details = {}): Error => Object.assign(new Error('raw server text'), { code, details });
const open = (mode: 'code' | 'setup'): void => {
  render(<QueryClientProvider client={new QueryClient()}><SecondStep /></QueryClientProvider>);
  act(() => useSecondStepStore.getState().open({ mode, ticket: 'ticket-1' }));
};
const type = (value: string): void => { fireEvent.change(screen.getByRole('textbox'), { target: { value } }); };
const press = (name: string): void => { fireEvent.click(screen.getByRole('button', { name })); };

describe('The second step', () => {
  beforeEach(() => { [...Object.values(api), ...Object.values(app)].forEach((mock) => mock.mockReset()); });
  afterEach(() => act(() => useSecondStepStore.getState().close()));

  it('signs in with a code from the app', async () => {
    api.verifyCode.mockResolvedValue(USER);
    open('code');
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    type('123 456');
    press('Sign in');
    await waitFor(() => expect(app.completeSignIn).toHaveBeenCalledWith(USER));
    expect(api.verifyCode).toHaveBeenCalledWith('ticket-1', '123456');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says what is wrong next to the field, and sends nothing incomplete', async () => {
    api.verifyCode.mockRejectedValue(refusal('INCORRECT_CODE'));
    open('code');
    type('12');
    press('Sign in');
    expect(screen.getByRole('alert').textContent).toBe('Type all 6 digits.');
    expect(api.verifyCode).not.toHaveBeenCalled();

    type('123456');
    press('Sign in');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('That code is not right. Use the newest one in the app.'));
    expect(app.completeSignIn).not.toHaveBeenCalled();
  });

  it('counts down after too many wrong codes', async () => {
    api.verifyCode.mockRejectedValue(refusal('RATE_LIMITED', { retryAfter: 300 }));
    open('code');
    type('123456');
    press('Sign in');
    expect((await screen.findByRole('timer')).textContent).toMatch(/^(5:00|4:59)$/);
    expect((screen.getByRole('button', { name: 'Sign in' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('takes a recovery code instead', async () => {
    api.verifyCode.mockResolvedValue(USER);
    open('code');
    press('I don’t have my phone: use a recovery code');
    type('k7qm2xhd9trw');
    press('Sign in');
    await waitFor(() => expect(api.verifyCode).toHaveBeenCalledWith('ticket-1', 'K7QM-2XHD-9TRW'));
  });

  it('connects the app, shows the recovery codes, and only then goes on', async () => {
    api.startSetup.mockResolvedValue({ secret: 'ABCDEFGH', otpauthUrl: 'otpauth://totp/x' });
    api.confirmSetup.mockResolvedValue({ user: USER, recoveryCodes: ['AAAA-BBBB-CCCC', 'DDDD-EEEE-FFFF'] });
    open('setup');
    expect(screen.getByTestId('setup-loading')).toBeTruthy();
    expect((await screen.findByTestId('app-key')).textContent).toBe('ABCD EFGH');
    type('123456');
    press('Connect and sign in');
    expect(await screen.findByText('AAAA-BBBB-CCCC')).toBeTruthy();
    expect(api.startSetup).toHaveBeenCalledTimes(1);
    expect(app.completeSignIn).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('DDDD-EEEE-FFFF')).toBeTruthy();

    press('I saved them');
    await waitFor(() => expect(app.completeSignIn).toHaveBeenCalledWith(USER));
  });

  it('asks for a code when the app was connected meanwhile', async () => {
    api.startSetup.mockRejectedValue(refusal('SECOND_STEP_ALREADY_SET_UP'));
    open('setup');
    expect(await screen.findByText('Enter your code')).toBeTruthy();
  });

  it('offers to try again when the setup does not load', async () => {
    api.startSetup.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ secret: 'ABCDEFGH', otpauthUrl: 'otpauth://totp/x' });
    open('setup');
    expect((await screen.findByRole('alert')).textContent).toContain('The setup could not be loaded.');
    press('Try again');
    expect(await screen.findByTestId('app-key')).toBeTruthy();
  });

  it('leads back to signing in when it took too long, and closes on Esc', async () => {
    api.verifyCode.mockRejectedValue(refusal('SECOND_STEP_EXPIRED'));
    open('code');
    type('123456');
    press('Sign in');
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in again' }));
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });

    act(() => useSecondStepStore.getState().open({ mode: 'code', ticket: 'ticket-2' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
