import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SecondStepNeeded } from '../two-step/pendingSecondStep';
import AuthModal from './AuthModal';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (key: string, fallback?: string, values: Record<string, unknown> = {}) =>
      (typeof fallback === 'string' ? fallback : key).replace(/{{(\w+)}}/g, (_, name: string) => String(values[name])),
  }),
}));
vi.mock('@/services/apiService', () => ({ getAvailableOAuthProviders: async () => ({ google: false, apple: false }) }));
vi.mock('@/constants/phoneCountryCodes', async (original) => ({
  ...(await original<typeof import('@/constants/phoneCountryCodes')>()),
  getDefaultPhoneCountryCode: async () => '+383',
}));
const app = { state: { isAuthModalOpen: true, authModalView: 'login' }, dispatch: vi.fn(), signup: vi.fn(), login: vi.fn(), requestPasswordReset: vi.fn(), loginWithSocial: vi.fn() };
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));

const field = (id: string): HTMLInputElement => document.getElementById(id) as HTMLInputElement;
const submitButton = (): HTMLButtonElement => document.querySelector('button[type="submit"]') as HTMLButtonElement;
const signIn = async (email: string): Promise<void> => {
  fireEvent.change(field('email'), { target: { value: email } });
  fireEvent.change(field('password'), { target: { value: 'wrong' } });
  await act(async () => { fireEvent.submit(field('email').form as HTMLFormElement); });
};
const closed = { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } };

describe('Signing in', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    app.dispatch.mockReset();
    app.login.mockReset();
    await act(async () => { render(<MemoryRouter><AuthModal /></MemoryRouter>); });
  });
  afterEach(() => vi.useRealTimers());

  it('counts down after too many wrong passwords, and then lets one try again', async () => {
    app.login.mockRejectedValue(Object.assign(new Error('Too many attempts. Please try again in 1 minute.'), { code: 'RATE_LIMITED', details: { retryAfter: 60 } }));
    await signIn('ana@example.com');
    expect(screen.getByRole('timer').textContent).toBe('1:00');
    expect(screen.getByRole('alert').textContent).toBe('Too many wrong tries. Please wait 1 min before the next one.');
    expect(submitButton().disabled).toBe(true);

    await act(async () => { vi.advanceTimersByTime(15_000); });
    expect(screen.getByRole('timer').textContent).toBe('0:45');
    await signIn('ana@example.com');
    expect(app.login).toHaveBeenCalledTimes(1);

    await act(async () => { vi.advanceTimersByTime(46_000); });
    expect(screen.queryByRole('timer')).toBeNull();
    expect(submitButton().disabled).toBe(false);
  });

  it('lets another address try meanwhile', async () => {
    app.login.mockRejectedValue(Object.assign(new Error('x'), { code: 'RATE_LIMITED', details: { retryAfter: 300 } }));
    await signIn('ana@example.com');
    fireEvent.change(field('email'), { target: { value: 'ben@example.com' } });
    expect(screen.queryByRole('timer')).toBeNull();
    expect(submitButton().disabled).toBe(false);
  });

  it('makes room for the second step without showing an error', async () => {
    app.login.mockRejectedValue(new SecondStepNeeded());
    await signIn('admin@example.com');
    expect(app.dispatch).toHaveBeenCalledWith(closed);
    expect(screen.queryByText('A second step is needed to sign in')).toBeNull();
  });

  it('shows why a password was refused', async () => {
    app.login.mockRejectedValue(new Error('Invalid credentials'));
    await signIn('ana@example.com');
    expect(screen.getByText('Invalid credentials')).toBeTruthy();
    expect(app.dispatch).not.toHaveBeenCalledWith(closed);
  });

  it('is a named dialog that takes the focus, above the photo viewer (6000) and the room styler (6100)', () => {
    const dialog = screen.getByRole('dialog', { name: 'auth:login.title' });
    expect(document.activeElement).toBe(dialog);
    const layer = dialog.parentElement?.className.match(/z-\[(\d+)\]/)?.[1];
    expect(Number(layer)).toBeGreaterThan(6100);
  });

  it('closes on Esc, asking first when something was typed', () => {
    fireEvent.change(field('email'), { target: { value: 'ana@example.com' } });
    fireEvent.keyDown(field('email'), { key: 'Escape' });
    expect(screen.getByText('Unsaved Changes')).toBeTruthy();
    expect(app.dispatch).not.toHaveBeenCalledWith(closed);

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByText('Unsaved Changes')).toBeNull();
    fireEvent.change(field('email'), { target: { value: '' } });
    fireEvent.keyDown(field('email'), { key: 'Escape' });
    expect(app.dispatch).toHaveBeenCalledWith(closed);
  });
});
