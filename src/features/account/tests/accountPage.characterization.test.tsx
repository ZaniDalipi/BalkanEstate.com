/**
 * Characterization tests for My Account, written before the P3-B5c split and
 * kept unchanged after it: which tab each URL shows, who is sent back to the
 * profile tab, the viewings badge, and the requests the profile and security
 * tabs send. The network is stubbed at `fetch`; the other features' tabs are
 * stand-ins, since they have their own tests.
 *
 * Pinned as they are (recorded as open items, not fixed here):
 *  - Edge's user agent reads as "Chrome" in the login history;
 *  - the Subscription tab is listed for buyers although it sends them back to the profile;
 *  - a licence refused for its format shows the server's message, not the expected format.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import MyAccountPage from '@/src/features/account/presentation/pages/MyAccountPage';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

type TestUser = {
  id: string; name: string; email: string; role: string; phone?: string; gender?: string;
  agencyId?: string; agencyName?: string; licenseNumber?: string; licenseVerified?: boolean;
  hasPassword?: boolean; provider?: string; avatarUrl?: string; avatarOptions?: string;
  subscription?: { tier?: string; plan?: string; status?: string; listingsLimit?: number };
};

const h = vi.hoisted(() => ({
  user: null as null | TestUser,
  dispatch: vi.fn(),
  updateUser: vi.fn(async (data: Record<string, unknown>) => data),
  logout: vi.fn(),
  logoutAllDevices: vi.fn(async () => undefined),
  checkAuthStatus: vi.fn(async () => undefined),
  confirm: vi.fn(async () => true),
  success: vi.fn(async () => undefined),
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: h.user, isAuthenticated: !!h.user, isAuthenticating: false },
    dispatch: h.dispatch, updateUser: h.updateUser, logout: h.logout,
    logoutAllDevices: h.logoutAllDevices, checkAuthStatus: h.checkAuthStatus,
  }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn(), goBack: vi.fn() }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: h.confirm }) }));
vi.mock('@/src/shared/hooks/useNotification', () => ({
  useNotification: () => ({ success: h.success, error: vi.fn(), warning: vi.fn(), info: vi.fn() }),
}));
vi.mock('@/src/infrastructure/api/payloadEncryption', async (orig) => ({
  ...(await orig<object>()),
  // Bodies and replies travel in clear text here, so the tests can read them.
  encryptSensitiveFields: async (body: Record<string, unknown>) => body,
  generateResponseKey: async () => null,
}));
vi.mock('@/src/shared/components/seo', async (orig) => ({ ...(await orig<object>()), SEO: () => null }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/src/shared/components/avatar/DefaultAvatar', () => ({ default: () => <span>default-avatar</span> }));

// Stand-ins for the other features' tabs and sections.
vi.mock('@/src/features/seller/MyListings.lazy', () => ({ default: () => <p>tab:listings</p> }));
vi.mock('@/src/features/promotions/MyPromotions.lazy', () => ({ default: () => <p>tab:promotions</p> }));
vi.mock('@/src/features/map/MyMeasurements.lazy', () => ({ default: () => <p>tab:measurements</p> }));
vi.mock('@/src/features/subscription/SubscriptionManagement.lazy', () => ({ default: () => <p>tab:subscription</p> }));
vi.mock('@/src/features/account/presentation/stats/ProfileStatistics', () => ({ default: () => <p>tab:performance</p> }));
vi.mock('@/src/features/open-houses/ViewingRequestsTab.lazy', () => ({ default: () => <p>tab:viewings</p> }));
vi.mock('@/src/features/account/presentation/profile/UserListingsSuggestions', () => ({ default: () => <p>suggestions</p> }));
vi.mock('@/src/features/business-directory/MyBusinessListings.lazy', () => ({ default: () => <p>tab:businesses</p> }));
vi.mock('@/src/features/listing-sources/MyListingFeeds.lazy', () => ({ default: () => <p>tab:feeds</p> }));
vi.mock('@/src/features/listing-sources/ImportReviewQueue.lazy', () => ({ default: () => <p>tab:importReview</p> }));
vi.mock('@/src/features/developments/DevelopmentsDashboardPage.page', () => ({ default: () => <p>tab:developments</p> }));
vi.mock('@/src/features/listing-sources', async (orig) => ({
  ...(await orig<object>()), usePendingImportCount: () => ({ data: { total: 0 } }),
}));
vi.mock('@/src/features/notifications', async (orig) => ({
  ...(await orig<object>()), NotificationSettingsSection: () => <p>notification-settings</p>,
}));
vi.mock('@/src/features/agencies', async (orig) => ({
  ...(await orig<object>()), AgencyManagementSection: () => <p>agency-management</p>,
}));
vi.mock('@/src/features/seller', async (orig) => ({ ...(await orig<object>()), MapLocationPicker: () => <p>map-picker</p> }));
vi.mock('@/src/features/credentials', async (orig) => ({
  ...(await orig<object>()),
  AgentLicenseModal: (p: { isOpen: boolean; phoneOnly?: boolean; onSubmit: (d: object) => Promise<void> }) => (p.isOpen ? (
    <div>
      <p>license-modal{p.phoneOnly ? ':phone-only' : ''}</p>
      <button onClick={() => { p.onSubmit({ licenseNumber: 'LIC-1', phone: '+38344111222' }).catch(() => undefined); }}>modal-submit</button>
    </div>
  ) : null),
}));
vi.mock('@/src/features/account/presentation/avatar/AvatarCustomizer', async (orig) => ({
  ...(await orig<object>()),
  default: (p: { isOpen: boolean; onSaveAvatar: (o: object) => void; onUploadPhoto: (f: File) => void }) => (p.isOpen ? (
    <div>
      <button onClick={() => p.onSaveAvatar({ top: 'shortFlat', skinColor: 'ffdbb4' })}>customizer-save</button>
      <button onClick={() => p.onUploadPhoto(new File(['x'], 'me.png', { type: 'image/png' }))}>customizer-upload</button>
    </div>
  ) : null),
}));

const BUYER: TestUser = { id: 'u1', name: 'Bora Buyer', email: 'bora@example.test', role: 'buyer', phone: '+38344000000', hasPassword: true };
const AGENT: TestUser = {
  id: 'a1', name: 'Arta Agent', email: 'arta@example.test', role: 'agent', phone: '+38344999999', hasPassword: true,
  agencyId: 'ag1', agencyName: 'Drita Homes', licenseNumber: 'RS-123', licenseVerified: true,
};
const SELLER: TestUser = { id: 's1', name: 'Sara Seller', email: 'sara@example.test', role: 'private_seller', phone: '+38344555555', hasPassword: true };

type Sent = { method: string; path: string; search: string; body: unknown };
let sent: Sent[] = [];
let unreadViewings = 0;
/** Replies that refuse the next request to a path: status and body. */
let refusals: Record<string, { status: number; body: unknown }> = {};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const LOGINS = Array.from({ length: 7 }, (_, i) => ({
  timestamp: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
  success: i !== 1,
  ipAddress: `10.0.0.${i}`,
  userAgent: i === 0 ? 'Mozilla/5.0 Chrome/120.0 Safari/537.36 Edg/120.0' : 'Mozilla/5.0 Firefox/121.0',
  failureReason: i === 1 ? 'Wrong password' : undefined,
}));

beforeEach(() => {
  sent = [];
  unreadViewings = 0;
  refusals = {};
  h.user = null;
  for (const fn of [h.dispatch, h.updateUser, h.logout, h.logoutAllDevices, h.checkAuthStatus, h.success]) fn.mockClear();
  h.confirm.mockClear();
  h.updateUser.mockImplementation(async (data: Record<string, unknown>) => ({ ...h.user, ...data }));
  vi.mocked(navigate).mockClear();
  vi.spyOn(tokenService, 'getAccessToken').mockImplementation(() => (h.user ? 'test-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const raw = init?.body;
    sent.push({ method, path, search: url.search, body: typeof raw === 'string' ? JSON.parse(raw) : raw ?? null });
    const refusal = refusals[path];
    if (refusal) { delete refusals[path]; return json(refusal.body, refusal.status); }
    if (path === '/notifications/unread-count-by-types') return json({ count: unreadViewings });
    if (path === '/auth/login-history') return json({ loginHistory: LOGINS, total: LOGINS.length });
    if (path === '/auth/switch-role') {
      const body = JSON.parse(String(raw)) as { role: string; phone?: string; licenseNumber?: string };
      return json({ user: { ...h.user, role: body.role, phone: body.phone ?? h.user?.phone, licenseNumber: body.licenseNumber } });
    }
    if (path === '/agents/user/a1') return json({ agent: { languages: ['English', 'Albanian'], specializations: ['Luxury'], serviceAreas: ['Prishtina'], yearsOfExperience: 5 } });
    if (path === '/agents/profile') return json({ agent: JSON.parse(String(raw)) });
    if (path === '/auth/save-avatar-options') return json({ user: { ...h.user, avatarOptions: '{"top":"shortFlat"}' } });
    if (path === '/auth/upload-avatar') return json({ user: { ...h.user, avatarUrl: 'https://cdn.example.test/a.webp' } });
    if (path.startsWith('/license/format-hint/')) return json({ countryCode: 'RS', formatHint: 'RS-#####', supportedCountries: ['RS'] });
    if (path === '/license/submit') return json({ message: 'ok', licenseStatus: 'pending', licenseNumber: 'RS-55555', country: 'RS' });
    if (path === '/agencies/ag1') return json({ agency: { _id: 'ag1', slug: 'drita-homes', name: 'Drita Homes' } });
    return json({ success: true, message: 'ok' });
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderAt = (user: TestUser | null, tab?: string) => {
  h.user = user;
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[tab ? `/account/${tab}` : '/account']}>
        <Routes>
          <Route path="/account" element={<MyAccountPage />} />
          <Route path="/account/:tab" element={<MyAccountPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const requests = (method: string, path: string) => sent.filter(r => r.method === method && r.path === path);
const lastBody = (method: string, path: string) => requests(method, path).at(-1)?.body as Record<string, unknown> | undefined;
const VIEWING_TYPES = ['new_viewing', 'viewing_approved', 'viewing_declined'];

describe('signed out', () => {
  it('shows the sign-in card and opens the sign-in window, coming back to the account', async () => {
    renderAt(null, 'profile');
    expect(screen.getByText('account:mustBeLoggedIn')).toBeInTheDocument();
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_PENDING_REDIRECT', payload: 'account' });
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    h.dispatch.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'account:signIn' }));
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_PENDING_REDIRECT', payload: 'account' });
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    expect(sent.filter(r => r.path.startsWith('/notifications'))).toHaveLength(0);
  });
});

describe('tabs from the URL', () => {
  it.each([
    [undefined, 'tab:listings'],
    ['listings', 'tab:listings'],
    ['my-listings', 'tab:listings'],
    ['residences', 'tab:developments'],
    ['my-promotions', 'tab:promotions'],
    ['stats', 'tab:performance'],
    ['statistics', 'tab:performance'],
    ['subscription', 'tab:subscription'],
    ['my-measurements', 'tab:measurements'],
    ['viewing-requests', 'tab:viewings'],
    ['my-businesses', 'tab:businesses'],
    ['external-feeds', 'tab:feeds'],
    ['import-review', 'tab:importReview'],
    ['imported-drafts', 'tab:importReview'],
    ['no-such-tab', 'tab:listings'],
  ])('an agent at /account/%s sees %s', async (slug, text) => {
    renderAt(AGENT, slug);
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each([
    ['settings', 'roles.yourRole'],
    ['profile-settings', 'roles.yourRole'],
    ['security', 'security.title'],
    ['email-prefs', 'notification-settings'],
  ])('/account/%s shows %s', async (slug, text) => {
    renderAt(BUYER, slug);
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('links each tab to its own address and switches tab by navigating', () => {
    renderAt(AGENT, 'profile');
    const security = screen.getByRole('link', { name: 'account:tabs.security' });
    expect(security.getAttribute('href')).toBe('/en/account/security');
    expect(screen.getByRole('link', { name: 'account:tabs.importReview' }).getAttribute('href')).toBe('/en/account/import-review');
    fireEvent.click(security);
    expect(navigate).toHaveBeenCalledWith(paths.account('security'), undefined);
  });

  it('lists the seller tabs only for sellers and buyers with a listing plan', () => {
    renderAt(BUYER, 'profile');
    expect(screen.queryByRole('link', { name: 'account:tabs.myListings' })).toBeNull();
    // Shown to buyers although it sends them back (open item).
    expect(screen.getByRole('link', { name: 'account:tabs.subscription' })).toBeInTheDocument();
  });

  it.each(['listings', 'developments', 'performance', 'subscription', 'promotions', 'viewings', 'feeds', 'import-review'])(
    'a buyer at /account/%s is sent to the profile, replacing the entry',
    (slug) => {
      renderAt(BUYER, slug);
      expect(navigate).toHaveBeenCalledWith(paths.account('profile'), { replace: true });
    },
  );

  it('keeps buyers with a listing plan on the seller tabs', async () => {
    renderAt({ ...BUYER, subscription: { listingsLimit: 5 } }, 'listings');
    expect(await screen.findByText('tab:listings')).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('logs out and goes to the search page', () => {
    renderAt(BUYER, 'profile');
    fireEvent.click(screen.getByRole('button', { name: 'account:logout' }));
    expect(h.logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(paths.search());
  });
});

describe('sidebar', () => {
  it('opens the agent\'s agency from the badge', async () => {
    renderAt(AGENT, 'profile');
    fireEvent.click(screen.getByTitle('account:ui.myAccountPage.viewAgencyDetails'));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(
      paths.agencyOf({ slug: 'drita-homes' }), { state: { agency: { _id: 'ag1', slug: 'drita-homes', name: 'Drita Homes' } } },
    ));
    expect(requests('GET', '/agencies/ag1')).toHaveLength(1);
  });

  it('shows the verified badge for licensed agents', () => {
    renderAt(AGENT, 'profile');
    expect(screen.getByText(/account:agent.verifiedAgent/)).toBeInTheDocument();
  });
});

describe('viewings badge', () => {
  const viewingsLink = () => screen.getByRole('link', { name: 'account:tabs.viewings' });

  it('asks for the unread viewing notifications and marks the tab', async () => {
    unreadViewings = 2;
    renderAt(AGENT, 'listings');
    await waitFor(() => expect(viewingsLink().querySelector('.bg-red-500.rounded-full')).not.toBeNull());
    const ask = requests('GET', '/notifications/unread-count-by-types')[0];
    expect(new URLSearchParams(ask.search).get('types')).toBe(VIEWING_TYPES.join(','));
    expect(requests('PATCH', '/notifications/read-by-types')).toHaveLength(0);
  });

  it('marks them read when the viewings tab is open, and clears the mark', async () => {
    unreadViewings = 2;
    renderAt(AGENT, 'viewings');
    await waitFor(() => expect(requests('PATCH', '/notifications/read-by-types')).toHaveLength(1));
    expect(lastBody('PATCH', '/notifications/read-by-types')).toEqual({ types: VIEWING_TYPES });
    await waitFor(() => expect(viewingsLink().querySelector('.bg-red-500.rounded-full')).toBeNull());
  });

  it('sends nothing to mark when there is nothing unread', async () => {
    renderAt(AGENT, 'viewings');
    await waitFor(() => expect(requests('GET', '/notifications/unread-count-by-types')).toHaveLength(1));
    await screen.findByText('tab:viewings');
    expect(requests('PATCH', '/notifications/read-by-types')).toHaveLength(0);
  });
});

describe('security tab', () => {
  const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

  it.each([
    ['short1!A', 'Abc1!', 'security.passwordMinLength'],
    ['upper', 'abcdefg1!', 'security.passwordNeedsUppercase'],
    ['lower', 'ABCDEFG1!', 'security.passwordNeedsLowercase'],
    ['number', 'Abcdefgh!', 'security.passwordNeedsNumber'],
    ['special', 'Abcdefgh1', 'security.passwordNeedsSpecial'],
  ])('refuses a new password without %s', async (_rule, password, error) => {
    renderAt(BUYER, 'security');
    type('security.currentPassword', 'Old-pass-1');
    type('security.newPassword', password);
    type('security.confirmNewPassword', password);
    fireEvent.click(screen.getByRole('button', { name: 'security.changePassword' }));
    expect(await screen.findByText(error)).toBeInTheDocument();
    expect(requests('POST', '/auth/change-password')).toHaveLength(0);
  });

  it('refuses two different new passwords', async () => {
    renderAt(BUYER, 'security');
    type('security.currentPassword', 'Old-pass-1');
    type('security.newPassword', 'New-pass-1');
    type('security.confirmNewPassword', 'New-pass-2');
    fireEvent.click(screen.getByRole('button', { name: 'security.changePassword' }));
    expect(await screen.findByText('security.passwordsDoNotMatch')).toBeInTheDocument();
  });

  it('changes the password, then signs out two seconds later', async () => {
    renderAt(BUYER, 'security');
    type('security.currentPassword', 'Old-pass-1');
    type('security.newPassword', 'New-pass-1!');
    type('security.confirmNewPassword', 'New-pass-1!');
    fireEvent.click(screen.getByRole('button', { name: 'security.changePassword' }));
    expect(await screen.findByText('security.passwordChangedSuccess')).toBeInTheDocument();
    expect(lastBody('POST', '/auth/change-password')).toEqual({ currentPassword: 'Old-pass-1', newPassword: 'New-pass-1!' });
    expect(h.dispatch).not.toHaveBeenCalledWith({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
    await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } }), { timeout: 3000 });
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_MODAL_VIEW', payload: 'login' });
    expect(navigate).toHaveBeenCalledWith(paths.search());
  });

  it('shows the server\'s reason when the change is refused', async () => {
    renderAt(BUYER, 'security');
    refusals['/auth/change-password'] = { status: 400, body: { message: 'Current password is incorrect' } };
    type('security.currentPassword', 'Wrong-1!');
    type('security.newPassword', 'New-pass-1!');
    type('security.confirmNewPassword', 'New-pass-1!');
    fireEvent.click(screen.getByRole('button', { name: 'security.changePassword' }));
    expect(await screen.findByText('Current password is incorrect')).toBeInTheDocument();
  });

  it('lets a social-login user set a password, then refreshes the session', async () => {
    renderAt({ ...BUYER, provider: 'google', hasPassword: false }, 'security');
    expect(screen.queryByLabelText('security.currentPassword')).toBeNull();
    type('security.newPassword', 'New-pass-1!');
    type('security.confirmNewPassword', 'New-pass-1!');
    fireEvent.click(screen.getByRole('button', { name: 'security.setPassword' }));
    expect(await screen.findByText('security.passwordSetSuccess')).toBeInTheDocument();
    expect(lastBody('POST', '/auth/set-password')).toEqual({ newPassword: 'New-pass-1!' });
    expect(h.checkAuthStatus).toHaveBeenCalled();
  });

  it('lists the last five sign-ins, and all of them on request', async () => {
    renderAt(BUYER, 'security');
    expect(await screen.findByText('security.recentLoginActivity')).toBeInTheDocument();
    expect(screen.getAllByText(/security\.(success|failed)/)).toHaveLength(5);
    expect(screen.getByText('Wrong password')).toBeInTheDocument();
    // Edge's user agent also names Chrome, and Chrome is checked first (open item).
    expect(screen.getAllByText('Chrome')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'security.showAll' }));
    expect(screen.getAllByText(/security\.(success|failed)/)).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: 'security.showLess' }));
    expect(screen.getAllByText(/security\.(success|failed)/)).toHaveLength(5);
  });

  it('logs out every device after confirming', async () => {
    renderAt(BUYER, 'security');
    fireEvent.click(screen.getByRole('button', { name: 'security.logoutAllDevices' }));
    await waitFor(() => expect(h.logoutAllDevices).toHaveBeenCalled());
    expect(navigate).toHaveBeenCalledWith(paths.search());
  });

  it('deletes the account with the password, clears the tokens and leaves', async () => {
    vi.mocked(localStorage.removeItem).mockClear();
    renderAt(BUYER, 'security');
    const remove = screen.getByRole('button', { name: 'security.deleteAccount' });
    expect(remove).toBeDisabled();
    fireEvent.change(screen.getByLabelText('security.enterPasswordToConfirm'), { target: { value: 'My-pass-1!' } });
    fireEvent.click(remove);
    await waitFor(() => expect(requests('POST', '/auth/delete-account')).toHaveLength(1));
    expect(lastBody('POST', '/auth/delete-account')).toEqual({ password: 'My-pass-1!' });
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(paths.search()));
    expect(localStorage.removeItem).toHaveBeenCalledWith('balkan_estate_token');
    expect(localStorage.removeItem).toHaveBeenCalledWith('balkan_estate_refresh_token');
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
  });

  it('deletes a password-less account with an empty body, and shows a refusal', async () => {
    renderAt({ ...BUYER, provider: 'google', hasPassword: false }, 'security');
    refusals['/auth/delete-account'] = { status: 400, body: { message: 'Cancel your subscription first' } };
    fireEvent.click(screen.getByRole('button', { name: 'security.deleteAccount' }));
    expect(await screen.findByText('Cancel your subscription first')).toBeInTheDocument();
    expect(lastBody('POST', '/auth/delete-account')).toEqual({});
    expect(navigate).not.toHaveBeenCalledWith(paths.search());
  });

  it('keeps the account when the confirmation is declined', async () => {
    h.confirm.mockResolvedValueOnce(false);
    renderAt({ ...BUYER, hasPassword: false, provider: 'google' }, 'security');
    fireEvent.click(screen.getByRole('button', { name: 'security.deleteAccount' }));
    await waitFor(() => expect(h.confirm).toHaveBeenCalled());
    expect(requests('POST', '/auth/delete-account')).toHaveLength(0);
  });
});

describe('profile tab', () => {
  const save = () => fireEvent.click(screen.getByRole('button', { name: 'profile.saveChanges' }));

  it('saves a buyer\'s details', async () => {
    renderAt(BUYER, 'profile');
    fireEvent.change(screen.getByLabelText('profile.fullName'), { target: { value: 'Bora B.' } });
    fireEvent.click(screen.getByRole('button', { name: 'profile.gender_female' }));
    save();
    await waitFor(() => expect(h.updateUser).toHaveBeenCalled());
    expect(h.updateUser).toHaveBeenCalledWith({
      name: 'Bora B.', phone: '+38344000000', city: '', country: '', address: '', avatarUrl: undefined, gender: 'female',
    });
    expect(requests('PUT', '/agents/profile')).toHaveLength(0);
    expect(await screen.findByRole('button', { name: 'profile.saved' })).toBeInTheDocument();
  });

  it('says so when the save fails', async () => {
    renderAt(BUYER, 'profile');
    h.updateUser.mockRejectedValueOnce(new Error('nope'));
    save();
    expect(await screen.findByText('account:ui.myAccountPage.failedToSaveChangesPlease')).toBeInTheDocument();
  });

  it('loads an agent\'s latest profile and saves its agent fields too', async () => {
    renderAt(AGENT, 'profile');
    await waitFor(() => expect(requests('GET', '/agents/user/a1')).toHaveLength(1));
    await waitFor(() => expect(screen.getByLabelText('agent.specializations')).toHaveValue('Luxury'));
    fireEvent.click(screen.getByRole('button', { name: 'German' }));
    fireEvent.change(screen.getByLabelText('agent.yearsOfExperience'), { target: { value: '7' } });
    save();
    await waitFor(() => expect(requests('PUT', '/agents/profile')).toHaveLength(1));
    expect(lastBody('PUT', '/agents/profile')).toEqual({
      languages: ['English', 'Albanian', 'German'], specializations: ['Luxury'], serviceAreas: ['Prishtina'],
      yearsOfExperience: 7, lat: 0, lng: 0,
    });
    expect(h.updateUser).toHaveBeenCalledWith(expect.objectContaining({ name: 'Arta Agent', phone: '+38344999999' }));
  });

  it('changes the email after confirming, and signs out', async () => {
    renderAt(BUYER, 'profile');
    fireEvent.change(screen.getByLabelText('profile.email'), { target: { value: 'new@example.test' } });
    expect(screen.getByText('profile.emailChangeWarning')).toBeInTheDocument();
    // Since main's security phase 2: an account with a password confirms it first
    fireEvent.change(screen.getByLabelText('security.enterPasswordToConfirm'), { target: { value: 'Current-Passw0rd!' } });
    save();
    await waitFor(() => expect(requests('POST', '/auth/change-email')).toHaveLength(1));
    expect(lastBody('POST', '/auth/change-email')).toEqual({ newEmail: 'new@example.test', password: 'Current-Passw0rd!' });
    await waitFor(() => expect(h.logout).toHaveBeenCalled());
    expect(h.updateUser).not.toHaveBeenCalled();
  });

  it('does nothing when the email change is not confirmed', async () => {
    h.confirm.mockResolvedValueOnce(false);
    renderAt(BUYER, 'profile');
    fireEvent.change(screen.getByLabelText('profile.email'), { target: { value: 'new@example.test' } });
    fireEvent.change(screen.getByLabelText('security.enterPasswordToConfirm'), { target: { value: 'Current-Passw0rd!' } });
    save();
    await waitFor(() => expect(h.confirm).toHaveBeenCalled());
    expect(requests('POST', '/auth/change-email')).toHaveLength(0);
    expect(h.updateUser).not.toHaveBeenCalled();
  });

  it('asks for the password before changing the email of an account that has one', async () => {
    renderAt(BUYER, 'profile');
    fireEvent.change(screen.getByLabelText('profile.email'), { target: { value: 'new@example.test' } });
    save();
    expect(await screen.findByRole('alert')).toHaveTextContent('security.enterPasswordToConfirm');
    expect(h.confirm).not.toHaveBeenCalled();
    expect(requests('POST', '/auth/change-email')).toHaveLength(0);
  });

  describe('role', () => {
    const pick = (role: string) => fireEvent.click(screen.getByRole('button', { name: role }));
    const confirmSwitch = () => fireEvent.click(screen.getByRole('button', { name: /roles\.hints\.switchTo/ }));

    it('switches a buyer with a phone to private seller after the hint', async () => {
      renderAt(BUYER, 'profile');
      pick('roles.privateSeller');
      expect(screen.getByRole('button', { name: /roles\.hints\.switchTo.*Private Seller/ })).toBeInTheDocument();
      confirmSwitch();
      await waitFor(() => expect(requests('POST', '/auth/switch-role')).toHaveLength(1));
      expect(lastBody('POST', '/auth/switch-role')).toEqual({ role: 'private_seller' });
      await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: expect.objectContaining({ role: 'private_seller' }) }));
    });

    it('cancelling the hint sends nothing', () => {
      renderAt(BUYER, 'profile');
      pick('roles.agent');
      fireEvent.click(screen.getByRole('button', { name: 'roles.hints.cancel' }));
      expect(screen.queryByRole('button', { name: /roles\.hints\.switchTo/ })).toBeNull();
      expect(requests('POST', '/auth/switch-role')).toHaveLength(0);
    });

    it('asks a buyer without a licence for it before becoming an agent, then saves everything', async () => {
      renderAt(BUYER, 'profile');
      pick('roles.agent');
      confirmSwitch();
      expect(screen.getByText('license-modal')).toBeInTheDocument();
      expect(requests('POST', '/auth/switch-role')).toHaveLength(0);
      fireEvent.click(screen.getByRole('button', { name: 'modal-submit' }));
      await waitFor(() => expect(requests('PUT', '/agents/profile')).toHaveLength(1));
      expect(lastBody('POST', '/auth/switch-role')).toEqual({ role: 'agent', licenseNumber: 'LIC-1', phone: '+38344111222' });
      expect(h.updateUser).toHaveBeenCalledWith(expect.objectContaining({ name: 'Bora Buyer', phone: '+38344111222', gender: 'male' }));
      expect(lastBody('PUT', '/agents/profile')).toEqual({
        languages: ['English'], specializations: [], serviceAreas: [], yearsOfExperience: 0, lat: 0, lng: 0,
      });
      await waitFor(() => expect(screen.queryByText('license-modal')).toBeNull());
      expect(h.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: expect.objectContaining({ role: 'agent', licenseNumber: 'LIC-1' }) });
    });

    it('asks only for a phone when a buyer without one becomes a private seller', () => {
      renderAt({ ...BUYER, phone: undefined }, 'profile');
      pick('roles.privateSeller');
      confirmSwitch();
      expect(screen.getByText('license-modal:phone-only')).toBeInTheDocument();
    });

    it('keeps agents from becoming buyers', () => {
      renderAt(AGENT, 'profile');
      expect(screen.getByRole('button', { name: 'roles.buyer' })).toBeDisabled();
    });

    it('warns agency members that they must leave before becoming private sellers', () => {
      renderAt(AGENT, 'profile');
      pick('roles.privateSeller');
      expect(screen.getByText('roles.agencyMemberWarning.title')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /roles\.hints\.switchTo/ })).toBeNull();
    });

    it('hides the role picker from admins', () => {
      renderAt({ ...BUYER, role: 'admin' }, 'profile');
      expect(screen.queryByText('roles.yourRole')).toBeNull();
    });
  });

  describe('avatar', () => {
    it('saves a built avatar', async () => {
      renderAt(SELLER, 'profile');
      fireEvent.click(screen.getByRole('button', { name: 'profile.customizeAvatar' }));
      fireEvent.click(screen.getByRole('button', { name: 'customizer-save' }));
      await waitFor(() => expect(h.success).toHaveBeenCalledWith('profile.success', 'profile.avatarSaved'));
      expect(lastBody('POST', '/auth/save-avatar-options')).toEqual({ avatarOptions: { top: 'shortFlat', skinColor: 'ffdbb4' } });
      expect(h.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: expect.objectContaining({ avatarUrl: null }) });
    });

    it('uploads a photo', async () => {
      renderAt(SELLER, 'profile');
      fireEvent.click(screen.getByRole('button', { name: 'profile.customizeAvatar' }));
      fireEvent.click(screen.getByRole('button', { name: 'customizer-upload' }));
      await waitFor(() => expect(h.success).toHaveBeenCalledWith('profile.success', 'profile.avatarUploaded'));
      const upload = requests('POST', '/auth/upload-avatar')[0];
      expect(upload.body).toBeInstanceOf(FormData);
      expect(((upload.body as FormData).get('avatar') as File).name).toBe('me.png');
      expect(h.dispatch).toHaveBeenCalledWith({
        type: 'UPDATE_USER', payload: expect.objectContaining({ avatarUrl: 'https://cdn.example.test/a.webp', avatarOptions: null }),
      });
    });

    it('shows the reason when the upload fails', async () => {
      renderAt(SELLER, 'profile');
      refusals['/auth/upload-avatar'] = { status: 413, body: { message: 'Image too large' } };
      fireEvent.click(screen.getByRole('button', { name: 'profile.customizeAvatar' }));
      fireEvent.click(screen.getByRole('button', { name: 'customizer-upload' }));
      expect(await screen.findByText('Image too large')).toBeInTheDocument();
    });
  });

  describe('agent details', () => {
    it('submits a licence with its country for review', async () => {
      renderAt({ ...AGENT, licenseNumber: undefined, licenseVerified: false }, 'profile');
      fireEvent.click(screen.getByRole('button', { name: 'agent.addLicense' }));
      const form = screen.getByText('agent.submitLicenseTitle').parentElement!.parentElement!;
      const submit = within(form).getByRole('button', { name: 'agent.submitForReview' });
      expect(submit).toBeDisabled();
      fireEvent.change(within(form).getByRole('combobox'), { target: { value: 'RS' } });
      await waitFor(() => expect(requests('GET', '/license/format-hint/RS')).toHaveLength(1));
      expect(await within(form).findByText(/RS-#####/)).toBeInTheDocument();
      fireEvent.change(within(form).getByRole('textbox'), { target: { value: ' RS-55555 ' } });
      fireEvent.click(submit);
      expect(await screen.findByText('agent.licensePending')).toBeInTheDocument();
      expect(lastBody('POST', '/license/submit')).toEqual({ licenseNumber: 'RS-55555', country: 'RS' });
      expect(h.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: expect.objectContaining({ licenseNumber: 'RS-55555', licenseVerified: false }) });
    });

    // The page looks for `formatHint` on the error, but the HTTP client keeps the reply's fields
    // under `details`, so the server's own message is shown (open item).
    it('shows the server\'s reason when the licence is refused', async () => {
      renderAt({ ...AGENT, licenseNumber: undefined, licenseVerified: false }, 'profile');
      fireEvent.click(screen.getByRole('button', { name: 'agent.addLicense' }));
      const form = screen.getByText('agent.submitLicenseTitle').parentElement!.parentElement!;
      fireEvent.change(within(form).getByRole('combobox'), { target: { value: 'RS' } });
      await waitFor(() => expect(requests('GET', '/license/format-hint/RS')).toHaveLength(1));
      refusals['/license/submit'] = { status: 400, body: { message: 'Bad format', formatHint: 'RS-#####' } };
      fireEvent.change(within(form).getByRole('textbox'), { target: { value: 'X' } });
      fireEvent.click(within(form).getByRole('button', { name: 'agent.submitForReview' }));
      expect(await screen.findByText('Bad format')).toBeInTheDocument();
    });

    it('adds and removes service areas', async () => {
      renderAt(AGENT, 'profile');
      await waitFor(() => expect(screen.getByText('Prishtina')).toBeInTheDocument());
      const areaSelect = screen.getByRole('option', { name: 'agent.addServiceArea' }).closest('select')!;
      const option = within(areaSelect).getAllByRole('option')[2] as HTMLOptionElement;
      fireEvent.change(areaSelect, { target: { value: option.value } });
      expect(screen.getAllByText(option.value).length).toBeGreaterThan(1);
      fireEvent.click(screen.getByText('Prishtina').parentElement!.querySelector('button')!);
      await waitFor(() => expect(screen.queryByText('Prishtina', { selector: 'span' })).toBeNull());
    });

    it('opens the agency page from "view agency"', async () => {
      renderAt(AGENT, 'profile');
      fireEvent.click(screen.getByRole('button', { name: 'agent.viewAgencyDetails' }));
      await waitFor(() => expect(navigate).toHaveBeenCalledWith('/agencies/drita-homes', expect.anything()));
    });
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
