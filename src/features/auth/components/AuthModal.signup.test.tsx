import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AuthModal from './AuthModal';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (key: string, fallback?: string, values: Record<string, string> = {}) =>
      (typeof fallback === 'string' ? fallback : key).replace(/{{(\w+)}}/g, (_, name: string) => values[name]),
  }),
}));
vi.mock('@/services/apiService', () => ({ getAvailableOAuthProviders: async () => ({ google: false, apple: false }) }));
vi.mock('@/constants/phoneCountryCodes', async (original) => ({
  ...(await original<typeof import('@/constants/phoneCountryCodes')>()),
  getCachedDefaultPhoneCode: async () => '+383',
}));

const app = { state: { isAuthModalOpen: true, authModalView: 'signup' }, dispatch: vi.fn(), signup: vi.fn(), login: vi.fn(), requestPasswordReset: vi.fn(), loginWithSocial: vi.fn() };
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));

const MESSAGE = 'An account with this email already exists';
const field = (id: string): HTMLInputElement => document.getElementById(id) as HTMLInputElement;
const countrySelect = (): HTMLSelectElement => document.querySelector('select') as HTMLSelectElement;
const type = (id: string, value: string): void => { fireEvent.change(field(id), { target: { value } }); };

const register = (email: string, phone = '44123456'): void => {
  type('email', email);
  type('phone', phone);
  type('password', 'Vrt-Kuca-7!Zid');
  type('confirmPassword', 'Vrt-Kuca-7!Zid');
  fireEvent.submit(field('email').form as HTMLFormElement);
};

describe('Registering', () => {
  beforeEach(async () => {
    app.dispatch.mockReset();
    app.signup.mockReset().mockRejectedValue(Object.assign(new Error('raw server text'), { code: 'EMAIL_TAKEN', statusCode: 409 }));
    render(<MemoryRouter><AuthModal /></MemoryRouter>);
    // The country is found out after opening
    await waitFor(() => expect(countrySelect().value).toBe('+383'));
  });

  it('with an email in use says so at the field and offers the ways in', async () => {
    register('ana@example.com');
    expect((await screen.findByRole('alert')).textContent).toBe(MESSAGE);
    expect(screen.queryByText('raw server text')).toBeNull();
    expect(field('email').getAttribute('aria-invalid')).toBe('true');

    const notice = screen.getByRole('alert').parentElement as HTMLElement;
    const [signIn, forgot] = Array.from(notice.querySelectorAll('button'));
    fireEvent.click(signIn);
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'login' });
    fireEvent.click(forgot);
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'forgotPassword' });
  });

  it('keeps that note when the field is left, and drops it when another address is typed', async () => {
    register('ana@example.com');
    await screen.findByRole('alert');
    fireEvent.blur(field('email'));
    expect(screen.getByText(MESSAGE)).toBeTruthy();
    type('email', 'ana.new@example.com');
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('counts down when too many accounts came from this connection, whatever the address', async () => {
    app.signup.mockRejectedValue(Object.assign(new Error('Too many attempts'), { code: 'RATE_LIMITED', details: { retryAfter: 300 } }));
    register('ana@example.com');
    expect((await screen.findByRole('timer')).textContent).toBe('5:00');
    expect(screen.getByText('Many accounts were created from this connection. Please wait 5 min before the next one.')).toBeTruthy();
    register('ben@example.com');
    expect(app.signup).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Too many attempts')).toBeNull();
  });

  it('shows other refusals as before', async () => {
    app.signup.mockRejectedValue(Object.assign(new Error('Phone number is required'), { code: 'PHONE_REQUIRED' }));
    register('ana@example.com');
    await waitFor(() => expect(screen.getByText('Phone number is required')).toBeTruthy());
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('refuses a phone number with more digits than the country has, until one is taken away or the country changes', async () => {
    const tooLong = 'This number has too many digits. Numbers with +383 have at most 8.';
    type('email', 'ana@example.com');
    type('phone', '441234567');
    expect(screen.getByText(tooLong)).toBeTruthy();
    type('password', 'Vrt-Kuca-7!Zid');
    type('confirmPassword', 'Vrt-Kuca-7!Zid');
    fireEvent.submit(field('email').form as HTMLFormElement);
    expect(app.signup).not.toHaveBeenCalled();

    fireEvent.change(countrySelect(), { target: { value: '+355' } });
    expect(screen.queryByText(tooLong)).toBeNull();
    fireEvent.submit(field('email').form as HTMLFormElement);
    await waitFor(() => expect(app.signup).toHaveBeenCalledWith('ana@example.com', 'Vrt-Kuca-7!Zid', { role: 'buyer', phone: '+355441234567' }));
  });

  it('works without a phone number, because everybody starts as a buyer', async () => {
    expect(field('phone').getAttribute('aria-describedby')).toBe('phone-hint');
    register('ana@example.com', '');
    await waitFor(() => expect(app.signup).toHaveBeenCalledWith('ana@example.com', 'Vrt-Kuca-7!Zid', { role: 'buyer', phone: undefined }));
  });

  it('refuses a number that is not finished, next to the field', () => {
    register('ana@example.com', '4410');
    expect(screen.getByRole('alert').textContent).toBe('This number has too few digits. Numbers with +383 have at least 8.');
    expect(app.signup).not.toHaveBeenCalled();
  });

  it('sends a number typed with the leading 0 without it', async () => {
    register('ana@example.com');
    type('phone', '044123456');
    fireEvent.submit(field('email').form as HTMLFormElement);
    await waitFor(() => expect(app.signup).toHaveBeenLastCalledWith('ana@example.com', 'Vrt-Kuca-7!Zid', { role: 'buyer', phone: '+38344123456' }));
  });

  it('says while typing that a password is too long, and refuses it until it is shorter', async () => {
    const tooLong = /^Password is too long\. Use at most 72 Latin letters/;
    const long = 'Vrt-Kuca-7!Zid'.repeat(6);
    type('email', 'ana@example.com');
    type('phone', '44123456');
    type('password', long.slice(0, 72));
    expect(screen.queryByText(tooLong)).toBeNull();
    type('password', long);
    type('confirmPassword', long);
    expect(screen.getByRole('alert').textContent).toMatch(tooLong);
    expect(field('password').getAttribute('aria-invalid')).toBe('true');
    fireEvent.submit(field('email').form as HTMLFormElement);
    expect(app.signup).not.toHaveBeenCalled();
    expect(screen.getAllByText(tooLong)).toHaveLength(1);

    type('password', 'Vrt-Kuca-7!Zid');
    type('confirmPassword', 'Vrt-Kuca-7!Zid');
    expect(screen.queryByText(tooLong)).toBeNull();
    fireEvent.submit(field('email').form as HTMLFormElement);
    await waitFor(() => expect(app.signup).toHaveBeenCalled());
  });
});
