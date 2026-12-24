import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { navigate } from '@/src/app/router/navigation';
import { useAdminStats } from '../hooks/useAdminStats';
import { paths } from '@/src/app/router/paths';
import type { AdminView } from '../../domain/adminView';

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
  const { t: _t } = useTranslation(['admin']);
  const { state } = useAppContext();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  // The header counters, for the admin role only (a super admin sees none) and
  // only with a token. While the session is being restored, keep the placeholders.
  const isAdmin = state.currentUser?.role === 'admin';
  const hasToken = !!tokenService.getAccessToken();
  const statsQuery = useAdminStats(isAdmin && hasToken);
  const stats = isAdmin ? statsQuery.data ?? null : null;
  const isLoadingStats = isAdmin ? hasToken && statsQuery.isPending : !!state.isAuthenticating;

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
          isLoadingStats={isLoadingStats}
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
