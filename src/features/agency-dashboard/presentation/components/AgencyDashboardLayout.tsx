import React, { useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import AgencyDashboardSidebar from './AgencyDashboardSidebar';
import AgencyDashboardHeader from './AgencyDashboardHeader';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useAgencyOverview } from '../hooks/useAgencyOverview';
import { usePendingJoinRequestCount } from '../hooks/usePendingJoinRequestCount';
import { useAgencyLiveUpdates } from '../hooks/useAgencyLiveUpdates';
import type { AgencyDashboardSection } from '@/src/shared/types/models';

interface AgencyDashboardLayoutProps {
  children: React.ReactNode;
  agencyId: string;
  activeSection: AgencyDashboardSection;
  onSectionChange: (section: AgencyDashboardSection) => void;
}

const AgencyDashboardLayout: React.FC<AgencyDashboardLayoutProps> = ({
  children,
  agencyId,
  activeSection,
  onSectionChange,
}) => {
  const { state } = useAppContext();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const { overview, isLoading: isLoadingOverview } = useAgencyOverview(agencyId);

  const pendingJoinRequestCount = usePendingJoinRequestCount(agencyId, !!overview?.canManage);
  // Agents leaving or joining, and new join requests, show without a reload.
  useAgencyLiveUpdates(agencyId);

  const handleBackToSite = () => navigate(paths.search());

  const handleBrowseProperties = () => navigate(paths.search());

  // The public agency page. The backend resolves agencies by id or slug.
  const handleBackToAgency = () => {
    if (agencyId) navigate(paths.agency(agencyId));
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {sidebarMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <AgencyDashboardSidebar
        activeSection={activeSection}
        onSectionChange={(section) => {
          onSectionChange(section);
          setSidebarMobileOpen(false);
        }}
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
        mobileOpen={sidebarMobileOpen}
        onMobileClose={() => setSidebarMobileOpen(false)}
        overview={overview}
        pendingJoinRequests={pendingJoinRequestCount}
        onBrowseProperties={handleBrowseProperties}
        onBackToAgency={handleBackToAgency}
      />

      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-72'
        }`}
      >
        <AgencyDashboardHeader
          overview={overview}
          isLoadingOverview={isLoadingOverview}
          onMenuClick={() => setSidebarMobileOpen(true)}
          onBackToSite={handleBackToSite}
          onBackToAgency={handleBackToAgency}
          onBrowseProperties={handleBrowseProperties}
          userName={state.currentUser?.name || 'Agency Owner'}
        />

        <main className="p-4 lg:p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AgencyDashboardLayout;
