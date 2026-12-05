/** The tabs of My Account and the URL slugs that open them (/account/:tab). */
import type { AccountUser } from './accountUser';

export type AccountTab =
  | 'listings' | 'developments' | 'performance' | 'profile' | 'subscription' | 'security' | 'promotions'
  | 'measurements' | 'viewings' | 'businesses' | 'feeds' | 'importReview' | 'notifications';

/** Every slug a tab answers to, aliases included. */
const TAB_BY_SLUG: Record<string, AccountTab> = {
  'listings': 'listings', 'my-listings': 'listings',
  'developments': 'developments', 'residences': 'developments', 'my-developments': 'developments',
  'promotions': 'promotions', 'my-promotions': 'promotions',
  'performance': 'performance', 'stats': 'performance', 'statistics': 'performance',
  'subscription': 'subscription',
  'profile': 'profile', 'settings': 'profile', 'profile-settings': 'profile',
  'security': 'security',
  'measurements': 'measurements', 'my-measurements': 'measurements',
  'viewings': 'viewings', 'viewing-requests': 'viewings',
  'businesses': 'businesses', 'my-businesses': 'businesses',
  'feeds': 'feeds', 'listing-feeds': 'feeds', 'external-feeds': 'feeds',
  'import-review': 'importReview', 'importReview': 'importReview', 'imported-drafts': 'importReview',
  'notifications': 'notifications', 'notification-settings': 'notifications',
  'email-preferences': 'notifications', 'email-prefs': 'notifications',
};

/** The slug each tab's own address uses. */
const SLUG_BY_TAB: Record<AccountTab, string> = {
  listings: 'listings', developments: 'developments', promotions: 'promotions', performance: 'performance',
  subscription: 'subscription', profile: 'profile', security: 'security', measurements: 'measurements',
  viewings: 'viewings', businesses: 'businesses', feeds: 'feeds', importReview: 'import-review', notifications: 'notifications',
};

/** The tab a slug opens; no slug, or one we don't know, opens the listings. */
export const tabFromSlug = (slug: string | undefined): AccountTab => TAB_BY_SLUG[slug || 'listings'] || 'listings';

export const slugOfTab = (tab: AccountTab): string => SLUG_BY_TAB[tab];

/** Tabs only for those who list properties; anyone else is sent to the profile. */
export const SELLER_ONLY_TABS: readonly AccountTab[] = [
  'listings', 'developments', 'performance', 'subscription', 'promotions', 'viewings', 'feeds', 'importReview',
];

/** Of those, the tabs that also render nothing for others while the redirect happens. */
export const SELLER_RENDERED_TABS: readonly AccountTab[] = ['listings', 'developments', 'promotions', 'viewings', 'feeds', 'importReview'];

/** Agents and private sellers, and buyers whose plan includes listings, get the seller tabs. */
export const hasSellerTabs = (user: Pick<AccountUser, 'role' | 'subscription'>): boolean =>
  user.role === 'agent' || user.role === 'private_seller'
  || (user.role === 'buyer' && (user.subscription?.listingsLimit ?? 0) > 0);

/** Whether this tab must send the user to the profile instead. */
export const redirectsToProfile = (tab: AccountTab, sellerTabs: boolean): boolean => !sellerTabs && SELLER_ONLY_TABS.includes(tab);
