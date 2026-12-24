import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useParams } from 'react-router-dom';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import AdminLayout from '../components/AdminLayout';
import type { AdminView } from '../../domain/adminView';
import DiscountCodeManager from '../components/DiscountCodeManager';
import PromotionCouponManager from '../components/PromotionCouponManager';
import PromotionPlansManager from '../components/PromotionPlansManager';
import UserManager from '../components/UserManager';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import InteractionHeatmap from '../components/InteractionHeatmap';
import PropertyManager from '../components/PropertyManager';
import { ArchivedListingsManager } from '../components/archive/ArchivedListingsManager';
import AgencyManager from '../components/AgencyManager';
import { ResidencesAdmin } from '../components/residences/ResidencesAdmin';
import PricingManager from '../components/PricingManager';
import InquiryManager from '../components/InquiryManager';
import AgentRequestManager from '../components/AgentRequestManager';
import SystemSettings from '../components/SystemSettings';
import ActivityLog from '../components/ActivityLog';
import ScoreManagementPanel from '../components/ScoreManagementPanel';
import HowItWorksManager from '../components/HowItWorksManager';
import EmailManager from '../components/EmailManager';
import SiteSettingsManager from '../components/SiteSettingsManager';
import PendingLicenses from '../components/PendingLicenses';
import VillaApprovals from '../components/VillaApprovals';
import VillaDestinationsManager from '../components/VillaDestinationsManager';
import CityShowcaseManager from '../components/CityShowcaseManager';
import CityPhotosManager from '../components/CityPhotosManager';
import BusinessListingManager from '../components/BusinessListingManager';
import ArticleManager from '@/src/features/blog/ArticleManager.page';
import AdBannerManager from '../components/AdBannerManager';
import type { AdminSection } from '@/src/shared/types/models';
import { ValuationIntelligencePanel } from '@/src/features/valuation/ValuationIntelligence.lazy';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { SoftIcon } from '@/src/shared/illustrations';

// Map URL sections to AdminView types
const urlToAdminView: Record<AdminSection, AdminView> = {
  'dashboard': 'dashboard',
  'ad-banners': 'adBanners',
  'heatmap': 'heatmap',
  'users': 'users',
  'inquiries': 'inquiries',
  'agent-requests': 'agentRequests',
  'discounts': 'discounts',
  'promotions': 'promotionCoupons',
  'promotion-plans': 'promotionPlans',
  'properties': 'properties',
  'archived-listings': 'archivedListings',
  'agencies': 'agencies',
  'residences': 'residences',
  'pricing': 'pricing',
  'activity': 'activity',
  'settings': 'settings',
  'how-it-works': 'howItWorks',
  'email-templates': 'emailTemplates',
  'site-settings': 'siteSettings',
  'business-listings': 'businessListings',
  'articles': 'articles',
  'villa-approvals': 'villaApprovals',
  'villa-destinations': 'villaDestinations',
  'city-showcase': 'cityShowcase',
  'city-photos': 'cityPhotos',
  'valuation-intelligence': 'valuationIntelligence',
};

// Map AdminView to URL sections
const adminViewToUrl: Record<AdminView, string> = {
  'dashboard': 'dashboard',
  'adBanners': 'ad-banners',
  'heatmap': 'heatmap',
  'users': 'users',
  'inquiries': 'inquiries',
  'agentRequests': 'agent-requests',
  'discounts': 'discounts',
  'promotionCoupons': 'promotions',
  'promotionPlans': 'promotion-plans',
  'properties': 'properties',
  'archivedListings': 'archived-listings',
  'agencies': 'agencies',
  'residences': 'residences',
  'pricing': 'pricing',
  'activity': 'activity',
  'settings': 'settings',
  'howItWorks': 'how-it-works',
  'emailTemplates': 'email-templates',
  'siteSettings': 'site-settings',
  'businessListings': 'business-listings',
  'articles': 'articles',
  'villaApprovals': 'villa-approvals',
  'villaDestinations': 'villa-destinations',
  'cityShowcase': 'city-showcase',
  'cityPhotos': 'city-photos',
  'valuationIntelligence': 'valuation-intelligence',
};

const AdminDashboard: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { state } = useAppContext();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The section is the URL's: /admin/:section
  const { section: urlSection } = useParams();
  const activeSection: AdminView = urlToAdminView[urlSection as AdminSection] || 'dashboard';

  const handleSectionChange = useCallback((section: AdminView) => {
    navigate(paths.admin(adminViewToUrl[section] as AdminSection));
  }, []);

  // Check if user has admin access
  useEffect(() => {
    const checkAdminAccess = async () => {
      const token = tokenService.getAccessToken();
      if (!token) {
        setError(t('admin:errors.notAuthenticated', 'Not authenticated'));
        return;
      }

      // Wait for user data to load before checking role
      if (!state.currentUser) {
        return; // Will re-run when currentUser is loaded
      }

      // Check if user has admin role
      if (state.currentUser.role !== 'admin' && state.currentUser.role !== 'super_admin') {
        setError(t('admin:errors.adminAccessRequired', 'Admin access required'));
        return;
      }

      // User is admin, authorize without extra API call
      setIsAuthorized(true);
    };

    checkAdminAccess();
  }, [state.currentUser, t]);

  // Redirect to home if not authenticated
  if (!state.isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-md text-center max-w-md w-full">
          <SoftIcon name="lock" className="w-16 h-16 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('admin:errors.accessDenied')}</h2>
          <p className="text-gray-600 mb-6">{t('admin:errors.pleaseLogin')}</p>
          <button
            onClick={() => navigate(paths.search())}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium transition-colors"
          >
            {t('admin:errors.goHome')}
          </button>
        </div>
      </div>
    );
  }

  // Show error if not authorized
  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-md text-center max-w-md w-full">
          <SoftIcon name="shield" className="w-16 h-16 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('admin:errors.accessDenied')}</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          {error.includes('VPN') && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 text-left">
              <div className="flex items-start gap-3">
                <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
                <p className="text-sm text-yellow-800">
                  {t('admin:errors.vpnRequired', { defaultValue: 'The admin panel requires VPN connection for security. Please connect to the authorized VPN and refresh.' })}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={() => navigate(paths.search())}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium transition-colors"
          >
            {t('admin:errors.goHome')}
          </button>
        </div>
      </div>
    );
  }

  // Show loading state while checking authorization
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">{t('admin:table.loading')}</p>
          <p className="mt-1 text-gray-400 text-sm">{t('admin:errors.verifyingAccess', 'Verifying admin access...')}</p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div className="space-y-6">
            <AnalyticsDashboard />
            <ScoreManagementPanel className="mt-2" />
          </div>
        );
      case 'heatmap':
        return <InteractionHeatmap />;
      case 'inquiries':
        return <InquiryManager />;
      case 'agentRequests':
        return <AgentRequestManager />;
      case 'activity':
        return <ActivityLog />;
      case 'pricing':
        return <PricingManager />;
      case 'promotionPlans':
        return <PromotionPlansManager />;
      case 'discounts':
        return <DiscountCodeManager />;
      case 'promotionCoupons':
        return <PromotionCouponManager />;
      case 'users':
        return (
          <>
            <PendingLicenses />
            <div className="mt-6">
              <UserManager />
            </div>
          </>
        );
      case 'villaApprovals':
        return <VillaApprovals />;
      case 'villaDestinations':
        return <VillaDestinationsManager />;
      case 'cityShowcase':
        return <CityShowcaseManager />;
      case 'cityPhotos':
        return <CityPhotosManager />;
      case 'valuationIntelligence':
        return (
          <React.Suspense fallback={<div className="h-64 animate-shimmer rounded-2xl" />}>
            <ValuationIntelligencePanel />
          </React.Suspense>
        );
      case 'properties':
        return <PropertyManager />;
      case 'archivedListings':
        return <ArchivedListingsManager />;
      case 'agencies':
        return <AgencyManager />;
      case 'residences':
        return <ResidencesAdmin />;
      case 'settings':
        return <SystemSettings />;
      case 'howItWorks':
        return <HowItWorksManager />;
      case 'emailTemplates':
        return <EmailManager />;
      case 'siteSettings':
        return <SiteSettingsManager />;
      case 'businessListings':
        return <BusinessListingManager />;
      case 'articles':
        return <ArticleManager />;
      case 'adBanners':
        return <AdBannerManager />;
      default:
        return <AnalyticsDashboard />;
    }
  };

  return (
    <AdminLayout
      activeSection={activeSection}
      onSectionChange={handleSectionChange}
    >
      {renderContent()}
    </AdminLayout>
  );
};

export default AdminDashboard;
