import type { TFunction } from 'i18next';
import type { AgencyDashboardSection } from '@/src/shared/types/models';
import type { SoftIconName } from '@/src/shared/illustrations';
import type { OverviewData } from '../../../domain/dashboardTypes';

export interface NavItem {
  id: AgencyDashboardSection;
  label: string;
  icon: SoftIconName;
  badge?: number;
  badgeColor?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUP_IDS = ['main', 'management', 'settings'];

/**
 * The dashboard's sections in their groups. Agents shows the pending join
 * requests (red, pulsing) when there are any, otherwise the number of agents.
 */
export const dashboardNavGroups = (t: TFunction, overview: OverviewData | null, pendingJoinRequests: number): NavGroup[] => [
  {
    id: 'main',
    label: t('agencyDashboard:sidebar.main', 'Main'),
    items: [
      { id: 'overview', label: t('agencyDashboard:sidebar.overview', 'Overview'), icon: 'chart' },
      {
        id: 'agents',
        label: t('agencyDashboard:sidebar.agents', 'Agents'),
        icon: 'users',
        badge: pendingJoinRequests > 0 ? pendingJoinRequests : overview?.totalAgents,
        badgeColor: pendingJoinRequests > 0 ? 'bg-red-500 ' : undefined,
      },
      {
        id: 'leads',
        label: t('agencyDashboard:sidebar.leads', 'Leads & Inquiries'),
        icon: 'envelope',
        badge: overview?.inquiriesThisMonth,
        badgeColor: overview?.inquiriesThisMonth ? 'bg-red-500' : undefined,
      },
      {
        id: 'opportunities',
        label: t('valuation:v2.opportunities.title', 'Seller opportunities'),
        icon: 'key',
      },
    ],
  },
  {
    id: 'management',
    label: t('agencyDashboard:sidebar.management', 'Management'),
    items: [
      { id: 'properties', label: t('agencyDashboard:sidebar.properties', 'Properties'), icon: 'home', badge: overview?.activeListings },
      { id: 'analytics', label: t('agencyDashboard:sidebar.analytics', 'Analytics'), icon: 'trendUp' },
      // Money is for the owner and admins only
      ...(overview?.canManage ? [{ id: 'financial' as const, label: t('agencyDashboard:sidebar.financial', 'Financial'), icon: 'cash' as const }] : []),
    ],
  },
  {
    id: 'settings',
    label: t('agencyDashboard:sidebar.settingsGroup', 'Settings'),
    items: [
      { id: 'profile', label: t('agencyDashboard:sidebar.profile', 'Agency Profile'), icon: 'building' },
      { id: 'team', label: t('agencyDashboard:sidebar.team', 'Team'), icon: 'chat' },
    ],
  },
];
