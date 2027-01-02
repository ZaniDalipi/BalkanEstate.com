import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { isAdminRole } from './roles/roleChoices';
import { useAdminStats } from '../hooks/useAdminStats';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

export type AdminView =
  | 'dashboard'
  | 'heatmap'
  | 'pricing'
  | 'promotionPlans'
  | 'discounts'
  | 'promotionCoupons'
  | 'users'
  | 'properties'
  | 'archivedListings'
  | 'agencies'
  | 'residences'
  | 'invoices'
  | 'limitRequests'
  | 'inquiries'
  | 'agentRequests'
  | 'settings'
  | 'siteSettings'
  | 'activity'
  | 'howItWorks'
  | 'emailTemplates'
  | 'businessListings'
  | 'articles'
  | 'villaApprovals'
  | 'villaDestinations'
  | 'cityShowcase'
  | 'adBanners'
  | 'cityPhotos'
  | 'valuationIntelligence';

interface AdminLayoutProps {
  children: React.ReactNode;
  activeSection: AdminView;
  onSectionChange: (section: AdminView) => void;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({
  children,
  activeSection,
  onSectionChange
}) => {
  const { t } = useTranslation(['admin']);
  const { state } = useAppContext();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const { data: stats, isError, refetch } = useAdminStats(isAdminRole(state.currentUser?.role));

  const handleBackToSite = () => {
    navigate(paths.search());
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Mobile sidebar overlay */}
      {sidebarMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <AdminSidebar
        activeSection={activeSection}
        onSectionChange={(section) => {
          onSectionChange(section);
          setSidebarMobileOpen(false);
        }}
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
        mobileOpen={sidebarMobileOpen}
        onMobileClose={() => setSidebarMobileOpen(false)}
        stats={stats?.overview}
      />

      {/* Main content area */}
      <div
        className={`transition-[margin] duration-300 ${
          sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-72'
        }`}
      >
        {/* Header */}
        <AdminHeader
          stats={stats?.overview}
          onRetryStats={isError ? () => void refetch() : undefined}
          onMenuClick={() => setSidebarMobileOpen(true)}
          onBackToSite={handleBackToSite}
          userName={state.currentUser?.name || 'Admin'}
          userRole={state.currentUser?.role || 'admin'}
        />

        {/* Page content */}
        <main className="p-4 lg:p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
