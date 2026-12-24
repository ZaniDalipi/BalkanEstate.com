/**
 * Characterization of the email-verification and password-reset screens and
 * the session-expired dialog, as they behave before the B8g move off
 * `services/apiService`. The network is stubbed at `fetch` and payload
 * encryption is a pass-through, so the tests hold whichever HTTP client
 * sends the requests. The test i18n renders keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

const h = vi.hoisted(() => ({
  ctx: {
    state: { isSessionExpiredModalOpen: true },
    dispatch: vi.fn(),
    logout: vi.fn(),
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

import VerifyEmailPage from '../presentation/components/VerifyEmailPage';
import ResetPasswordPage from '../presentation/components/ResetPasswordPage';
import EmailVerificationBanner from '../presentation/components/EmailVerificationBanner';
import EmailVerificationRequired from '../presentation/components/EmailVerificationRequired';
import SessionExpiredModal from '../presentation/components/SessionExpiredModal';
import { tokenService } from '@/src/infrastructure/api/tokenService';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

type Call = { method: string; path: string; body?: unknown };
let calls: Call[];
let routes: Record<string, (body: unknown) => Response>;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const api = () => calls.filter((c) => !c.path.startsWith('/health') && !c.path.startsWith('/auth/encryption-key'));
const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

beforeEach(() => {
  vi.clearAllMocks();
  calls = [];
  routes = {};
  tokenService.clearTokens();
  window.history.replaceState(null, '', '/');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = (init?.method || 'GET').toUpperCase();
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method, path, body });
    const route = routes[`${method} ${path}`];
    return route ? route(body) : json({});
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  tokenService.clearTokens();
});

describe('VerifyEmailPage (characterization)', () => {
  it('says there is no token when the link has none, and sends nothing', async () => {
    render(<VerifyEmailPage />);
    expect(await screen.findByText('auth:verifyEmail.noToken')).toBeInTheDocument();
    expect(api()).toEqual([]);
  });

  it('verifies the token from the link, signs in with the returned token and hands over after 3 s', async () => {
    window.history.replaceState(null, '', '/verify-email?token=tok-1');
    routes['POST /auth/verify-email'] = () => json({ success: true, message: 'ok', accessToken: 'at-v' });
    const done = vi.fn();
    render(<VerifyEmailPage onVerificationComplete={done} />);
    expect(screen.getByText('auth:verifyEmail.verifying')).toBeInTheDocument();
    expect(await screen.findByText('auth:verifyEmail.successTitle')).toBeInTheDocument();
    expect(screen.getByText('auth:verifyEmail.redirecting')).toBeInTheDocument();
    expect(api()).toEqual([{ method: 'POST', path: '/auth/verify-email', body: { token: 'tok-1' } }]);
    expect(tokenService.getAccessToken()).toBe('at-v');
    expect(done).not.toHaveBeenCalled();
    await act(async () => { await new Promise((r) => setTimeout(r, 3100)); });
    expect(done).toHaveBeenCalledTimes(1);
  }, 10_000);

  it('sends a verified user without a token to sign in', async () => {
    window.history.replaceState(null, '', '/verify-email?token=tok-2');
    routes['POST /auth/verify-email'] = () => json({ success: true, message: 'ok' });
    render(<VerifyEmailPage onVerificationComplete={vi.fn()} />);
    expect(await screen.findByText('auth:verifyEmail.redirectingToLogin')).toBeInTheDocument();
    expect(tokenService.getAccessToken()).toBeNull();
  });

  it('shows the server\'s reason when verification fails, then resends', async () => {
    window.history.replaceState(null, '', '/verify-email?token=old');
    routes['POST /auth/verify-email'] = () => json({ message: 'Token expired' }, 400);
    routes['POST /auth/resend-verification'] = () => json({ success: true, message: 'sent' });
    render(<VerifyEmailPage />);
    expect(await screen.findByText('Token expired')).toBeInTheDocument();
    fireEvent.change(document.getElementById('resendEmail')!, { target: { value: 'ana@example.com' } });
    await act(async () => { fireEvent.submit(document.getElementById('resendEmail')!.closest('form')!); });
    expect(await screen.findByText('auth:verifyEmail.checkEmail')).toBeInTheDocument();
    expect(api().at(-1)).toEqual({ method: 'POST', path: '/auth/resend-verification', body: { email: 'ana@example.com' } });
  });

  it('shows the message of an unsuccessful answer', async () => {
    window.history.replaceState(null, '', '/verify-email?token=x');
    routes['POST /auth/verify-email'] = () => json({ success: false, message: 'Already used' });
    render(<VerifyEmailPage />);
    expect(await screen.findByText('Already used')).toBeInTheDocument();
  });
});

describe('ResetPasswordPage (characterization)', () => {
  const fill = (pw: string, confirm = pw) => {
    fireEvent.change(document.getElementById('password')!, { target: { value: pw } });
    fireEvent.change(document.getElementById('confirmPassword')!, { target: { value: confirm } });
  };
  const submit = () => act(async () => { fireEvent.click(document.querySelector('button[type="submit"]')!); });

  it('says the link is invalid without a token', async () => {
    render(<ResetPasswordPage />);
    expect(await screen.findByText('resetPassword.errors.invalidToken')).toBeInTheDocument();
  });

  it('checks the match, then the rules, before sending', async () => {
    window.history.replaceState(null, '', '/reset-password?token=t1');
    render(<ResetPasswordPage />);
    fill('Vjosa!Lumi9', 'other');
    await submit();
    expect(screen.getByText('resetPassword.errors.passwordsMismatch')).toBeInTheDocument();
    fill('password1A!');
    await submit();
    expect(screen.getByText('resetPassword.errors.requirementsFailed')).toBeInTheDocument();
    expect(api()).toEqual([]);
  });

  it('resets the password, signs in and goes home after 2 s', async () => {
    window.history.replaceState(null, '', '/reset-password?token=t1');
    routes['POST /auth/reset-password'] = () => json({ user: { id: 'u1', name: 'Ana' }, accessToken: 'at-r' });
    render(<ResetPasswordPage />);
    fill('Vjosa!Lumi9');
    await submit();
    expect(api()).toEqual([{ method: 'POST', path: '/auth/reset-password', body: { token: 't1', newPassword: 'Vjosa!Lumi9' } }]);
    expect(await screen.findByText('resetPassword.successTitle')).toBeInTheDocument();
    expect(tokenService.getAccessToken()).toBe('at-r');
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user: { id: 'u1', name: 'Ana' } } });
    await act(async () => { await new Promise((r) => setTimeout(r, 2100)); });
    expect(h.navigate).toHaveBeenLastCalledWith(expect.not.stringContaining('search'));
    expect(h.navigate).toHaveBeenCalledTimes(2);
  }, 10_000);

  it('shows the server\'s reason', async () => {
    window.history.replaceState(null, '', '/reset-password?token=t1');
    routes['POST /auth/reset-password'] = () => json({ message: 'Reset link expired' }, 400);
    render(<ResetPasswordPage />);
    fill('Vjosa!Lumi9');
    await submit();
    expect(await screen.findByText('Reset link expired')).toBeInTheDocument();
  });

  it('opens sign-in from "back to login"', () => {
    render(<ResetPasswordPage />);
    fireEvent.click(screen.getByText('resetPassword.backToLogin'));
    expect(h.ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'login' });
  });
});

describe('EmailVerificationBanner (characterization)', () => {
  it('resends to the given email and confirms', async () => {
    routes['POST /auth/resend-verification'] = () => json({ success: true, message: 'sent' });
    render(<EmailVerificationBanner email="ana@example.com" />);
    await act(async () => { fireEvent.click(screen.getByText('auth:verificationBanner.resend')); });
    expect(api()).toEqual([{ method: 'POST', path: '/auth/resend-verification', body: { email: 'ana@example.com' } }]);
    expect(screen.getByText('auth:verificationBanner.emailSent')).toBeInTheDocument();
  });

  it('shows the error and can be dismissed', async () => {
    routes['POST /auth/resend-verification'] = () => json({ message: 'Slow down' }, 429);
    const onDismiss = vi.fn();
    render(<EmailVerificationBanner email="ana@example.com" onDismiss={onDismiss} />);
    await act(async () => { fireEvent.click(screen.getByText('auth:verificationBanner.resend')); });
    expect(await screen.findByText('Slow down')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'auth:ui.emailVerificationBanner.dismiss' }));
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('EmailVerificationRequired (characterization)', () => {
  it('resends, then waits 60 s before the next resend', async () => {
    routes['POST /auth/resend-verification'] = () => json({ success: true, message: 'sent' });
    render(<EmailVerificationRequired email="ana@example.com" />);
    await act(async () => { fireEvent.click(screen.getByText('auth:verifyEmail.resendButton')); });
    expect(api()).toEqual([{ method: 'POST', path: '/auth/resend-verification', body: { email: 'ana@example.com' } }]);
    const cooling = screen.getByText('auth:verifyEmail.resendCooldown').closest('button')!;
    expect(cooling).toBeDisabled();
  });

  it('shows the resend error', async () => {
    routes['POST /auth/resend-verification'] = () => json({ message: 'Nope' }, 500);
    render(<EmailVerificationRequired email="ana@example.com" />);
    await act(async () => { fireEvent.click(screen.getByText('auth:verifyEmail.resendButton')); });
    expect(await screen.findByText('Nope')).toBeInTheDocument();
  });

  it('signs out from the button', async () => {
    h.ctx.logout.mockResolvedValue(undefined);
    render(<EmailVerificationRequired email="ana@example.com" />);
    await act(async () => { fireEvent.click(screen.getByText('auth:verifyEmail.logout')); });
    expect(h.ctx.logout).toHaveBeenCalled();
    await flush();
  });
});

describe('SessionExpiredModal (characterization)', () => {
  it('renders nothing while the session is valid', () => {
    h.ctx.state = { isSessionExpiredModalOpen: false };
    const { container } = render(<SessionExpiredModal />);
    expect(container).toBeEmptyDOMElement();
    h.ctx.state = { isSessionExpiredModalOpen: true };
  });

  it('opens sign-in, or just closes', () => {
    render(<SessionExpiredModal />);
    fireEvent.click(screen.getByText('auth:sessionExpired.loginAgain'));
    expect(h.ctx.dispatch).toHaveBeenNthCalledWith(1, { type: 'HIDE_SESSION_EXPIRED_MODAL' });
    expect(h.ctx.dispatch).toHaveBeenNthCalledWith(2, { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    fireEvent.click(screen.getByText('auth:sessionExpired.continueBrowsing'));
    expect(h.ctx.dispatch).toHaveBeenLastCalledWith({ type: 'HIDE_SESSION_EXPIRED_MODAL' });
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.ctx.dispatch);
});
