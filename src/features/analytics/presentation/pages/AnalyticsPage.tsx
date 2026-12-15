import React from 'react';
import { navigate } from '@/src/app/router/navigation';
import { paths, pathForView } from '@/src/app/router/paths';
import { RentalDashboardStats } from '@/src/features/rental';
import PremiumUpgradeBanner from '../components/PremiumUpgradeBanner';
import AnalyticsBackdrop from '../components/dashboard/AnalyticsBackdrop';
import AnalyticsHero from '../components/dashboard/AnalyticsHero';
import DashboardError from '../components/dashboard/DashboardError';
import InsightsSection from '../components/dashboard/InsightsSection';
import PropertiesSection from '../components/dashboard/PropertiesSection';
import SignedOutCard from '../components/dashboard/SignedOutCard';
import StatsGrid from '../components/dashboard/StatsGrid';
import AnalyticsSidebar from '../components/sidebar/AnalyticsSidebar';
import { useAnalyticsDashboard } from '../hooks/useAnalyticsDashboard';

const openProperty = (propertyId: string) => navigate(paths.property(propertyId));
const openPricing = () => navigate(paths.pricing());
const addListing = () => navigate(pathForView('create-listing') ?? paths.home());

/** Analytics dashboard: listing performance, insights and charts. */
const AnalyticsPage: React.FC = () => {
  const d = useAnalyticsDashboard();

  if (!d.currentUser) return <SignedOutCard onSignIn={d.openAuthModal} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/30 overflow-y-auto relative">
      <AnalyticsBackdrop />
      <div className="max-w-7xl mx-auto px-4 py-6 relative z-10">
        <AnalyticsHero
          overview={d.dashboard?.overview}
          isPremium={d.isPremium}
          isLoading={d.isLoading}
          period={d.period}
          onPeriodChange={d.setPeriod}
          onDownload={d.download}
          isDownloading={d.isDownloading}
        />
        {d.errorKey && <DashboardError reasonKey={d.errorKey} isRetrying={d.isFetching} onRetry={d.retry} />}
        <StatsGrid overview={d.dashboard?.overview} weeklyData={d.weeklyData} isLoading={d.isLoading} />

        {d.myProperties.some(p => p.listingType === 'rent') && (
          <div className="mb-6">
            <RentalDashboardStats properties={d.myProperties} />
          </div>
        )}
        {!d.isPremium && !d.isLoading && (
          <div className="mb-6">
            <PremiumUpgradeBanner />
          </div>
        )}
        {d.isPremium && d.dashboard?.insights && d.dashboard.insights.length > 0 && (
          <InsightsSection insights={d.dashboard.insights} onNavigateToProperty={openProperty} />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <PropertiesSection
            propertiesStats={d.propertiesStats}
            isLoading={d.isLoading}
            maxViews={d.maxViews}
            onPropertyClick={openProperty}
            onAddProperty={addListing}
          />
          <AnalyticsSidebar
            topPerformers={d.dashboard?.topPerformers}
            needsAttention={d.dashboard?.needsAttention}
            deviceStats={d.deviceStats}
            trafficStats={d.trafficStats}
            hourlyDistribution={d.dashboard?.hourlyDistribution}
            isPremium={d.isPremium}
            onPropertyClick={openProperty}
            onUpgradeClick={openPricing}
          />
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
