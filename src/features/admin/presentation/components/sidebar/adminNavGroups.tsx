import React from 'react';
import type { TFunction } from 'i18next';
import {
  ChartBarIcon,
  TicketIcon,
  UsersIcon,
  UserGroupIcon,
  HomeIcon,
  BuildingOfficeIcon,
  HomeModernIcon,
  StarIcon,
  CurrencyEuroIcon,
  EnvelopeIcon,
  Cog6ToothIcon,
  ClockIcon,
  PlayCircleIcon,
  RocketLaunchIcon,
  BuildingStorefrontIcon,
  PhotoIcon,
  ArchiveBoxIcon,
} from '@/src/shared/icons';
import type { AdminView } from '../../../domain/adminView';

/** The figures some sidebar items show as a badge. */
export interface SidebarStats {
  totalUsers?: number;
  totalProperties?: number;
  totalAgencies?: number;
  newInquiries?: number;
  unverifiedUsers?: number;
  pendingVillas?: number;
}

export interface NavItem {
  id: AdminView;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  badgeColor?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/** The groups open when the admin arrives. */
export const INITIALLY_OPEN_GROUPS = ['overview', 'content', 'marketing'];

/** The admin sidebar's sections, grouped, with their badges. */
export const adminNavGroups = (t: TFunction, stats?: SidebarStats): NavGroup[] => [
  {
    id: 'overview',
    label: t('admin:sidebar.overview', 'Overview'),
    items: [
      {
        id: 'dashboard',
        label: t('admin:sidebar.dashboard'),
        icon: <ChartBarIcon className="w-5 h-5" />
      },
      {
        id: 'heatmap',
        label: t('admin:sidebar.interactionHeatmap', 'Interaction Heatmap'),
        icon: <ChartBarIcon className="w-5 h-5" />
      },
      {
        id: 'inquiries',
        label: t('admin:sidebar.inquiries', 'Inquiries'),
        icon: <EnvelopeIcon className="w-5 h-5" />,
        badge: stats?.newInquiries,
        badgeColor: 'bg-red-500'
      },
      {
        id: 'agentRequests',
        label: t('admin:sidebar.agentRequests', 'Agent Requests'),
        icon: <UserGroupIcon className="w-5 h-5" />
      },
      {
        id: 'activity',
        label: t('admin:sidebar.activityLog', 'Activity Log'),
        icon: <ClockIcon className="w-5 h-5" />
      },
      {
        id: 'valuationIntelligence',
        label: t('valuation:v2.admin.title', 'Valuation & Referral Intelligence'),
        icon: <ChartBarIcon className="w-5 h-5" />
      },
    ]
  },
  {
    id: 'content',
    label: t('admin:sidebar.contentManagement', 'Content'),
    items: [
      {
        id: 'users',
        label: t('admin:sidebar.usersAndAgents'),
        icon: <UsersIcon className="w-5 h-5" />,
        badge: stats?.unverifiedUsers,
        badgeColor: 'bg-yellow-500'
      },
      {
        id: 'properties',
        label: t('admin:sidebar.properties'),
        icon: <HomeIcon className="w-5 h-5" />,
        badge: stats?.totalProperties
      },
      {
        id: 'archivedListings',
        label: t('admin:sidebar.archivedListings', 'Archived Listings'),
        icon: <ArchiveBoxIcon className="w-5 h-5" />
      },
      {
        id: 'villaApprovals',
        label: t('admin:sidebar.villaApprovals', 'Villa Approvals'),
        icon: <StarIcon className="w-5 h-5" />,
        badge: stats?.pendingVillas,
        badgeColor: 'bg-[#E8B820]'
      },
      {
        id: 'villaDestinations',
        label: t('admin:sidebar.villaDestinations', 'Villa Destinations'),
        icon: <StarIcon className="w-5 h-5" />,
      },
      {
        id: 'cityShowcase',
        label: t('admin:sidebar.cityShowcase', 'City Gallery'),
        icon: <BuildingOfficeIcon className="w-5 h-5" />,
      },
      {
        id: 'cityPhotos',
        label: t('admin:sidebar.cityPhotos', 'City Photos'),
        icon: <PhotoIcon className="w-5 h-5" />,
      },
      {
        id: 'agencies',
        label: t('admin:sidebar.agencies'),
        icon: <BuildingOfficeIcon className="w-5 h-5" />,
        badge: stats?.totalAgencies
      },
      {
        id: 'residences',
        label: t('admin:sidebar.residences', 'Developments & residences'),
        icon: <HomeModernIcon className="w-5 h-5" />,
      },
      {
        id: 'howItWorks',
        label: t('admin:sidebar.howItWorks', 'How It Works'),
        icon: <PlayCircleIcon className="w-5 h-5" />
      },
      {
        id: 'businessListings',
        label: t('admin:sidebar.businessListings', 'Business Listings'),
        icon: <BuildingStorefrontIcon className="w-5 h-5" />
      },
      {
        id: 'articles',
        label: t('admin:sidebar.articles', 'Articles'),
        icon: <StarIcon className="w-5 h-5" />
      },
    ]
  },
  {
    id: 'marketing',
    label: t('admin:sidebar.marketing', 'Marketing'),
    items: [
      {
        id: 'pricing',
        label: t('admin:sidebar.pricing', 'Pricing & Plans'),
        icon: <CurrencyEuroIcon className="w-5 h-5" />
      },
      {
        id: 'promotionPlans',
        label: t('admin:sidebar.promotionPlans', 'Promotion Plans'),
        icon: <RocketLaunchIcon className="w-5 h-5" />
      },
      {
        id: 'discounts',
        label: t('admin:sidebar.discountCodes'),
        icon: <TicketIcon className="w-5 h-5" />
      },
      {
        id: 'promotionCoupons',
        label: t('admin:sidebar.promotionCoupons'),
        icon: <StarIcon className="w-5 h-5" />
      },
      {
        id: 'adBanners',
        label: t('admin:sidebar.adBanners', 'Ad Banners'),
        icon: <PhotoIcon className="w-5 h-5" />
      },
    ]
  },
  {
    id: 'system',
    label: t('admin:sidebar.system', 'System'),
    items: [
      {
        id: 'emailTemplates',
        label: t('admin:sidebar.emailTemplates', 'Email Templates'),
        icon: <EnvelopeIcon className="w-5 h-5" />
      },
      {
        id: 'siteSettings',
        label: t('admin:sidebar.siteSettings', 'Site Settings'),
        icon: <Cog6ToothIcon className="w-5 h-5" />
      },
      {
        id: 'settings',
        label: t('admin:sidebar.settings', 'Settings'),
        icon: <Cog6ToothIcon className="w-5 h-5" />
      },
    ]
  }
];
