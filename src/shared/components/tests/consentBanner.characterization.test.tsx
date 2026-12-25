/**
 * Characterization of the cookie banner before its split: when it appears,
 * the compact and the settings views, what each button records (accept,
 * reject, custom with essential forced on), closing without consent (button
 * or Escape), the settings event that reopens it with the stored choice, and
 * the language of the Learn more link.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

const consent = vi.hoisted(() => ({ consented: false, dismissed: false, stored: null as null | Record<string, boolean> }));
vi.mock('@/src/shared/utils/cookieConsent', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/src/shared/utils/cookieConsent')>();
  return {
    ...real,
    hasConsentedToCookies: vi.fn(() => consent.consented),
    wasConsentDismissedThisSession: vi.fn(() => consent.dismissed),
    getEffectiveCookiePreferences: vi.fn(() => consent.stored ?? { ...real.DENY_ALL }),
    saveConsentRecord: vi.fn(),
    markConsentDismissed: vi.fn(),
    notifyConsentChanged: vi.fn(),
  };
});
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string, d?: string) => (d ? `${k}|${d}` : k) }),
}));

import ConsentBanner from '@/src/shared/components/ConsentBanner';
import * as cc from '@/src/shared/utils/cookieConsent';

const dialog = () => document.body.querySelector('[role="dialog"]');
const show = () => { const r = render(<ConsentBanner />); act(() => { vi.advanceTimersByTime(1000); }); return r; };

beforeEach(() => {
  vi.useFakeTimers();
  consent.consented = false; consent.dismissed = false; consent.stored = null;
  vi.mocked(cc.saveConsentRecord).mockClear();
  vi.mocked(cc.markConsentDismissed).mockClear();
  vi.mocked(cc.notifyConsentChanged).mockClear();
  window.history.replaceState(null, '', '/');
});
afterEach(() => { vi.useRealTimers(); });

describe('ConsentBanner (characterization)', () => {
  it('appears after one second when nothing was chosen or dismissed', () => {
    render(<ConsentBanner />);
    act(() => { vi.advanceTimersByTime(999); });
    expect(dialog()).toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(dialog()).not.toBeNull();
  });

  it.each([['consented', { consented: true }], ['dismissed this session', { dismissed: true }]])('stays away when %s', (_n, state) => {
    Object.assign(consent, state);
    show();
    expect(dialog()).toBeNull();
  });

  it('compact view, with the Learn more link in the page language', () => {
    window.history.replaceState(null, '', '/sq/prona');
    show();
    expect(document.body.innerHTML).toMatchSnapshot();
  });

  it('only some languages keep their prefix on the link', () => {
    window.history.replaceState(null, '', '/bs/x');
    show();
    expect(screen.getByText('common:cookies.learnMore|Learn more').getAttribute('href')).toBe('/en/cookies');
  });

  it('Accept all and Reject all record the choice and close', () => {
    show();
    fireEvent.click(screen.getByText('common:cookies.acceptAll|Accept All'));
    expect(cc.saveConsentRecord).toHaveBeenCalledWith({ ...cc.ACCEPT_ALL }, 'accepted');
    expect(cc.notifyConsentChanged).toHaveBeenCalledWith({ ...cc.ACCEPT_ALL });
    expect(dialog()).toBeNull();

    act(() => { window.dispatchEvent(new Event(cc.COOKIE_SETTINGS_EVENT)); });
    fireEvent.click(screen.getByText('common:cookies.rejectAll|Reject All'));
    expect(cc.saveConsentRecord).toHaveBeenLastCalledWith({ ...cc.DENY_ALL }, 'rejected');
  });

  it('settings view: nothing pre-ticked; saving keeps essential on', () => {
    show();
    fireEvent.click(screen.getByText('common:cookies.customize|Customize'));
    expect(document.body.innerHTML).toMatchSnapshot();
    const boxes = Array.from(document.body.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    expect(boxes.map((b) => b.checked)).toEqual([false, false, false]);
    fireEvent.click(boxes[1]);
    fireEvent.click(screen.getByText('common:cookies.savePreferences|Save Preferences'));
    expect(cc.saveConsentRecord).toHaveBeenCalledWith({ ...cc.DENY_ALL, analytics: true, essential: true }, 'custom');
  });

  it('closing records no consent and re-asserts the effective choice; Escape does the same', () => {
    show();
    fireEvent.click(screen.getAllByLabelText('common:cookies.close|Close without accepting — only essential cookies will be used')[0]);
    expect(cc.markConsentDismissed).toHaveBeenCalledTimes(1);
    expect(cc.saveConsentRecord).not.toHaveBeenCalled();
    expect(cc.notifyConsentChanged).toHaveBeenCalledWith({ ...cc.DENY_ALL });
    expect(dialog()).toBeNull();

    act(() => { window.dispatchEvent(new Event(cc.COOKIE_SETTINGS_EVENT)); });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(cc.markConsentDismissed).toHaveBeenCalledTimes(2);
    expect(dialog()).toBeNull();
  });

  it('the settings event reopens it on the settings view with the stored choice', () => {
    consent.consented = true;
    consent.stored = { essential: true, functional: true, analytics: false, marketing: true };
    render(<ConsentBanner />);
    act(() => { window.dispatchEvent(new Event(cc.COOKIE_SETTINGS_EVENT)); });
    const boxes = Array.from(document.body.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    expect(boxes.map((b) => b.checked)).toEqual([true, false, true]);
  });
});
