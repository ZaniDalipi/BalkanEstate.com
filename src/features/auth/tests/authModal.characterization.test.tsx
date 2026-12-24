/**
 * Characterization of the sign-in window (`AuthModal`) as it behaves before
 * the B8g split: validation, what it hands to the app's sign-in actions,
 * the password-reset steps, which social buttons it offers, and closing.
 * The app context is a stub; the network is stubbed at `fetch` (the social
 * providers list and the phone-country lookup). The test i18n renders keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const h = vi.hoisted(() => ({
  ctx: {
    state: { isAuthModalOpen: true, authModalView: 'login' as string },
    dispatch: vi.fn(),
    login: vi.fn(),
    signup: vi.fn(),
    requestPasswordReset: vi.fn(),
    loginWithSocial: vi.fn(),
  },
  navigate: vi.fn(),
}));

vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => h.ctx }));
vi.mock('@/src/app/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/router/navigation')>()),
  navigate: h.navigate,
}));
vi.mock('@/src/infrastructure/api/payloadEncryption', () => ({
  encryptSensitiveFields: async (body: unknown) => body,
  generateResponseKey: async () => null,
  decryptResponse: async (body: unknown) => body,
  invalidatePublicKey: () => undefined,
  isEncryptedPayload: () => false,
}));

import AuthModal from '../presentation/components/AuthModal';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { dialogsDirect, recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

let providers: unknown;
let providersFail: boolean;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const renderModal = (view = 'login', path = '/') => {
  h.ctx.state = { isAuthModalOpen: true, authModalView: view };
  dialogsDirect.openAuth(view as never);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><AuthModal /></MemoryRouter></QueryClientProvider>);
};
const type = (id: string, value: string) => fireEvent.change(document.getElementById(id)!, { target: { value } });
const submit = () => fireEvent.click(document.querySelector('button[type="submit"]')!);

beforeEach(() => {
  vi.clearAllMocks();
  providers = { providers: { google: true, apple: false } };
  providersFail = false;
  h.ctx.login.mockResolvedValue({ id: 'u1' });
  h.ctx.signup.mockResolvedValue({ id: 'u1' });
  h.ctx.requestPasswordReset.mockResolvedValue(undefined);
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('ipapi.co')) return json({ country_code: 'XK' });
    if (url.includes('/auth/oauth/providers')) return providersFail ? json({ message: 'x' }, 500) : json(providers);
    return json({});
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe('AuthModal: sign in (characterization)', () => {
  it('asks for the email and password before calling sign-in', async () => {
    renderModal();
    submit();
    expect(await screen.findByText('auth:validation.email.required')).toBeInTheDocument();
    expect(screen.getByText('auth:validation.pleaseEnterPassword')).toBeInTheDocument();
    expect(h.ctx.login).not.toHaveBeenCalled();
  });

  it('rejects a malformed email', async () => {
    renderModal();
    type('email', 'ana@');
    type('password', 'x');
    submit();
    expect(await screen.findByText('auth:validation.email.invalid')).toBeInTheDocument();
    expect(h.ctx.login).not.toHaveBeenCalled();
  });

  it('signs in and closes the window', async () => {
    renderModal();
    type('email', 'ana@example.com');
    type('password', 'whatever');
    await act(async () => { submit(); });
    expect(h.ctx.login).toHaveBeenCalledWith('ana@example.com', 'whatever');
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } });
  });

  it('shows the sign-in error and stays open', async () => {
    h.ctx.login.mockRejectedValue(new Error('Invalid credentials'));
    renderModal();
    type('email', 'ana@example.com');
    type('password', 'whatever');
    await act(async () => { submit(); });
    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
    expect(h.ctx.dispatch).not.toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } });
  });

  it('switches between the sign-in and sign-up tabs and to the reset view', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'auth:signup.title' }));
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'signup' });
    // The window now really switches to sign-up; go back to sign-in for its reset link.
    act(() => dialogsDirect.setAuthView('login'));
    fireEvent.click(screen.getByText('auth:login.forgotPassword'));
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'forgotPassword' });
  });
});

describe('AuthModal: sign up (characterization)', () => {
  it('blocks a weak password, a mismatch and a missing phone', async () => {
    renderModal('signup');
    type('email', 'ana@example.com');
    type('password', 'short');
    type('confirmPassword', 'other');
    submit();
    expect(await screen.findByText('Password must be at least 8 characters long.')).toBeInTheDocument();
    expect(screen.getByText('auth:validation.passwordsDoNotMatch')).toBeInTheDocument();
    expect(screen.getByText('auth:validation.phone.required')).toBeInTheDocument();
    expect(h.ctx.signup).not.toHaveBeenCalled();
  });

  it('names a sequence or a common word in the password', async () => {
    renderModal('signup');
    fireEvent.change(document.getElementById('password')!, { target: { value: 'Xyz123!Aa' } });
    fireEvent.blur(document.getElementById('password')!);
    expect(await screen.findByText('auth:validation.password.sequentialWithMatch')).toBeInTheDocument();
  });

  it('signs up as a buyer with the full phone number, using the detected country code', async () => {
    renderModal('signup');
    await waitFor(() => expect((document.querySelector('select') as HTMLSelectElement).value).toBe('+383'));
    type('email', 'ana@example.com');
    type('password', 'Vjosa!Lumi9');
    type('confirmPassword', 'Vjosa!Lumi9');
    type('phone', '44 987 654');
    await act(async () => { submit(); });
    expect(h.ctx.signup).toHaveBeenCalledWith('ana@example.com', 'Vjosa!Lumi9', { role: 'buyer', phone: '+38344987654' });
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } });
  });
});

describe('AuthModal: password reset (characterization)', () => {
  it('sends the reset email and shows the success view', async () => {
    renderModal('forgotPassword');
    type('resetEmail', 'ana@example.com');
    await act(async () => { submit(); });
    expect(h.ctx.requestPasswordReset).toHaveBeenCalledWith('ana@example.com');
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'forgotPasswordSuccess' });
  });

  it('checks the email first', async () => {
    renderModal('forgotPassword');
    await act(async () => { submit(); });
    expect(await screen.findByText('auth:validation.email.required')).toBeInTheDocument();
    expect(h.ctx.requestPasswordReset).not.toHaveBeenCalled();
  });

  it('shows the error from the reset request', async () => {
    h.ctx.requestPasswordReset.mockRejectedValue(new Error('Too many requests'));
    renderModal('forgotPassword');
    type('resetEmail', 'ana@example.com');
    await act(async () => { submit(); });
    expect(await screen.findByText('Too many requests')).toBeInTheDocument();
  });

  it('goes back to sign-in from the success view', () => {
    renderModal('forgotPasswordSuccess');
    expect(screen.getByText('auth:forgotPassword.checkEmail')).toBeInTheDocument();
    fireEvent.click(screen.getByText('auth:forgotPassword.backToLogin'));
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'login' });
  });
});

describe('AuthModal: social sign-in (characterization)', () => {
  it('offers only the providers the server turns on', async () => {
    renderModal();
    expect(await screen.findByText('auth:login.google')).toBeInTheDocument();
    expect(screen.queryByText('auth:login.apple')).not.toBeInTheDocument();
  });

  it('counts only an explicit true', async () => {
    providers = { providers: { google: 'yes', apple: 1, facebook: true } };
    renderModal();
    await waitFor(() => expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/auth/oauth/providers'), expect.anything()));
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(screen.queryByText('auth:login.orContinueWith')).not.toBeInTheDocument();
  });

  it('offers none when the list cannot be read', async () => {
    providersFail = true;
    renderModal();
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(screen.queryByText('auth:login.orContinueWith')).not.toBeInTheDocument();
  });
});

describe('AuthModal: closing (characterization)', () => {
  it('closes straight away when nothing was typed, keeping the URL', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'auth:validation.closeAuthModal' }));
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } });
    expect(h.navigate).not.toHaveBeenCalled();
  });

  it('moves /login on to the search page when closed there', () => {
    renderModal('login', '/en/login');
    fireEvent.click(screen.getByRole('button', { name: 'auth:validation.closeAuthModal' }));
    expect(h.navigate).toHaveBeenCalledWith(expect.stringContaining('search'), { replace: true });
  });

  it('asks before discarding typed text', () => {
    renderModal();
    type('email', 'ana@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'auth:validation.closeAuthModal' }));
    expect(h.ctx.dispatch).not.toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } });
    expect(screen.getByText('confirmation.unsavedChanges.title')).toBeInTheDocument();
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.ctx.dispatch);
});
