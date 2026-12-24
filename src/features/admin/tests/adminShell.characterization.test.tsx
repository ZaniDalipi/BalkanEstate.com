/**
 * Characterization of the admin shell before the B8h move: who gets in, which
 * section each URL shows, and how a section change navigates. The sections
 * themselves are stubs. The test i18n renders keys.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const stub = vi.hoisted(() => (name: string) => ({ default: () => name }));
const h = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
  token: 'tok' as string | null,
  section: undefined as string | undefined,
  navigate: vi.fn(),
}));

vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: h.state, dispatch: vi.fn() }) }));
vi.mock('react-router-dom', async (orig) => ({ ...(await orig<object>()), useParams: () => ({ section: h.section }) }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: h.navigate }));
vi.mock('@/src/infrastructure/api/tokenService', async (orig) => {
  const real = await orig<{ tokenService: object }>();
  return { ...real, tokenService: { ...real.tokenService, getAccessToken: () => h.token } };
});

// The layout: shows the section and offers a sidebar change.
vi.mock('../presentation/components/AdminLayout', () => ({
  default: ({ children, activeSection, onSectionChange }: { children: React.ReactNode; activeSection: string; onSectionChange: (s: string) => void }) => (
    <div>
      <p data-testid="active">{activeSection}</p>
      <button onClick={() => onSectionChange('adBanners')}>go ad banners</button>
      <button onClick={() => onSectionChange('promotionCoupons')}>go coupons</button>
      {children}
    </div>
  ),
}));
vi.mock('../presentation/components/AnalyticsDashboard', () => stub('AnalyticsDashboard'));
vi.mock('../presentation/components/ScoreManagementPanel', () => stub('ScoreManagementPanel'));
vi.mock('../presentation/components/InteractionHeatmap', () => stub('InteractionHeatmap'));
vi.mock('../presentation/components/InquiryManager', () => stub('InquiryManager'));
vi.mock('../presentation/components/AgentRequestManager', () => stub('AgentRequestManager'));
vi.mock('../presentation/components/ActivityLog', () => stub('ActivityLog'));
vi.mock('../presentation/components/PricingManager', () => stub('PricingManager'));
vi.mock('../presentation/components/PromotionPlansManager', () => stub('PromotionPlansManager'));
vi.mock('../presentation/components/DiscountCodeManager', () => stub('DiscountCodeManager'));
vi.mock('../presentation/components/PromotionCouponManager', () => stub('PromotionCouponManager'));
vi.mock('../presentation/components/UserManager', () => stub('UserManager'));
vi.mock('../presentation/components/PendingLicenses', () => stub('PendingLicenses'));
vi.mock('../presentation/components/VillaApprovals', () => stub('VillaApprovals'));
vi.mock('../presentation/components/VillaDestinationsManager', () => stub('VillaDestinationsManager'));
vi.mock('../presentation/components/CityShowcaseManager', () => stub('CityShowcaseManager'));
vi.mock('../presentation/components/CityPhotosManager', () => stub('CityPhotosManager'));
vi.mock('../presentation/components/PropertyManager', () => stub('PropertyManager'));
vi.mock('../presentation/components/AgencyManager', () => stub('AgencyManager'));
vi.mock('../presentation/components/SystemSettings', () => stub('SystemSettings'));
vi.mock('../presentation/components/HowItWorksManager', () => stub('HowItWorksManager'));
vi.mock('../presentation/components/EmailManager', () => stub('EmailManager'));
vi.mock('../presentation/components/SiteSettingsManager', () => stub('SiteSettingsManager'));
vi.mock('../presentation/components/BusinessListingManager', () => stub('BusinessListingManager'));
vi.mock('../presentation/components/AdBannerManager', () => stub('AdBannerManager'));
vi.mock('../presentation/components/archive/ArchivedListingsManager', () => ({ ArchivedListingsManager: () => <p>ArchivedListingsManager</p> }));
vi.mock('../presentation/components/residences/ResidencesAdmin', () => ({ ResidencesAdmin: () => <p>ResidencesAdmin</p> }));
vi.mock('@/src/features/blog/ArticleManager.page', () => stub('ArticleManager'));
vi.mock('@/src/features/valuation/ValuationIntelligence.lazy', () => ({ ValuationIntelligencePanel: () => <p>ValuationIntelligencePanel</p> }));

import AdminDashboard from '../presentation/pages/AdminDashboard';

const admin = { id: 'a1', name: 'Ada', role: 'admin' };

beforeEach(() => {
  h.state = { isAuthenticated: true, currentUser: admin };
  h.token = 'tok';
  h.section = undefined;
  h.navigate.mockReset();
});

describe('admin access', () => {
  it('asks a signed-out visitor to sign in, and the button goes to the search page', () => {
    h.state = { isAuthenticated: false, currentUser: null };
    render(<AdminDashboard />);
    expect(screen.getByText('admin:errors.pleaseLogin')).toBeInTheDocument();
    fireEvent.click(screen.getByText('admin:errors.goHome'));
    expect(h.navigate).toHaveBeenCalledWith('/search');
  });

  it('refuses a session with no access token', () => {
    h.token = null;
    render(<AdminDashboard />);
    expect(screen.getByText('admin:errors.notAuthenticated')).toBeInTheDocument();
  });

  it('refuses a signed-in user who is not an admin', () => {
    h.state = { isAuthenticated: true, currentUser: { ...admin, role: 'buyer' } };
    render(<AdminDashboard />);
    expect(screen.getByText('admin:errors.adminAccessRequired')).toBeInTheDocument();
    expect(screen.queryByTestId('active')).toBeNull();
  });

  it('waits while the user is still loading', () => {
    h.state = { isAuthenticated: true, currentUser: null };
    render(<AdminDashboard />);
    expect(screen.getByText('admin:errors.verifyingAccess')).toBeInTheDocument();
  });

  it('lets a super admin in', () => {
    h.state = { isAuthenticated: true, currentUser: { ...admin, role: 'super_admin' } };
    render(<AdminDashboard />);
    expect(screen.getByTestId('active')).toHaveTextContent('dashboard');
  });
});

describe('sections from the URL', () => {
  it('shows the dashboard with the score panel by default and for an unknown section', () => {
    const first = render(<AdminDashboard />);
    expect(first.container).toHaveTextContent('AnalyticsDashboardScoreManagementPanel');
    first.unmount();
    h.section = 'no-such-section';
    const second = render(<AdminDashboard />);
    expect(screen.getByTestId('active')).toHaveTextContent('dashboard');
    expect(second.container).toHaveTextContent('AnalyticsDashboardScoreManagementPanel');
  });

  it.each([
    ['heatmap', 'heatmap', 'InteractionHeatmap'],
    ['inquiries', 'inquiries', 'InquiryManager'],
    ['agent-requests', 'agentRequests', 'AgentRequestManager'],
    ['activity', 'activity', 'ActivityLog'],
    ['pricing', 'pricing', 'PricingManager'],
    ['promotion-plans', 'promotionPlans', 'PromotionPlansManager'],
    ['discounts', 'discounts', 'DiscountCodeManager'],
    ['promotions', 'promotionCoupons', 'PromotionCouponManager'],
    ['villa-approvals', 'villaApprovals', 'VillaApprovals'],
    ['villa-destinations', 'villaDestinations', 'VillaDestinationsManager'],
    ['city-showcase', 'cityShowcase', 'CityShowcaseManager'],
    ['city-photos', 'cityPhotos', 'CityPhotosManager'],
    ['properties', 'properties', 'PropertyManager'],
    ['archived-listings', 'archivedListings', 'ArchivedListingsManager'],
    ['agencies', 'agencies', 'AgencyManager'],
    ['residences', 'residences', 'ResidencesAdmin'],
    ['settings', 'settings', 'SystemSettings'],
    ['how-it-works', 'howItWorks', 'HowItWorksManager'],
    ['email-templates', 'emailTemplates', 'EmailManager'],
    ['site-settings', 'siteSettings', 'SiteSettingsManager'],
    ['business-listings', 'businessListings', 'BusinessListingManager'],
    ['articles', 'articles', 'ArticleManager'],
    ['ad-banners', 'adBanners', 'AdBannerManager'],
  ])('/admin/%s shows %s', (url, view, component) => {
    h.section = url;
    render(<AdminDashboard />);
    expect(screen.getByTestId('active')).toHaveTextContent(view);
    expect(screen.getByText(component)).toBeInTheDocument();
  });

  it('shows the pending licences above the users', () => {
    h.section = 'users';
    render(<AdminDashboard />);
    expect(screen.getByTestId('active').parentElement).toHaveTextContent(/PendingLicenses\s*UserManager/);
  });

  it('shows the valuation panel', async () => {
    h.section = 'valuation-intelligence';
    render(<AdminDashboard />);
    expect(await screen.findByText('ValuationIntelligencePanel')).toBeInTheDocument();
  });
});

describe('changing section', () => {
  it('navigates to the section URL', () => {
    render(<AdminDashboard />);
    fireEvent.click(screen.getByText('go ad banners'));
    expect(h.navigate).toHaveBeenLastCalledWith('/admin/ad-banners');
    fireEvent.click(screen.getByText('go coupons'));
    expect(h.navigate).toHaveBeenLastCalledWith('/admin/promotions');
  });
});
