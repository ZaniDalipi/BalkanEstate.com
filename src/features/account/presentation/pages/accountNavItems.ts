import type { SoftIconName } from '@/src/shared/illustrations';
import type { AccountTab } from '../../domain/accountTabs';

export interface NavItem {
  tab: AccountTab;
  labelKey: string;
  fallback?: string;
  icon: SoftIconName;
}

/** The tabs only sellers (and buyers whose plan includes listings) see, in order. */
export const SELLER_NAV: readonly NavItem[] = [
  { tab: 'listings', labelKey: 'account:tabs.myListings', fallback: 'My Listings', icon: 'home' },
  { tab: 'developments', labelKey: 'account:tabs.residences', fallback: 'Residences', icon: 'building' },
  { tab: 'promotions', labelKey: 'account:tabs.promotions', fallback: 'My Promotions', icon: 'sparkles' },
  { tab: 'performance', labelKey: 'account:tabs.performance', icon: 'chart' },
  { tab: 'viewings', labelKey: 'account:tabs.viewings', fallback: 'Viewing Requests', icon: 'calendar' },
  { tab: 'feeds', labelKey: 'account:tabs.feeds', fallback: 'External Feeds', icon: 'globe' },
  { tab: 'importReview', labelKey: 'account:tabs.importReview', fallback: 'Imported Drafts', icon: 'docCheck' },
];

/** The tabs everyone sees. */
export const COMMON_NAV: readonly NavItem[] = [
  { tab: 'businesses', labelKey: 'account:tabs.myBusinesses', fallback: 'My Businesses', icon: 'store' },
  { tab: 'profile', labelKey: 'account:tabs.profileSettings', icon: 'user' },
  { tab: 'subscription', labelKey: 'account:tabs.subscription', fallback: 'Subscription', icon: 'card' },
  { tab: 'measurements', labelKey: 'account:tabs.measurements', fallback: 'Measurements', icon: 'pin' },
  { tab: 'security', labelKey: 'account:tabs.security', icon: 'shield' },
  { tab: 'notifications', labelKey: 'account:tabs.notifications', fallback: 'Notifications', icon: 'bell' },
];
