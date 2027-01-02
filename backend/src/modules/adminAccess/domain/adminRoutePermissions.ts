import type { Permission } from '../../../shared/authorization';

/**
 * Which permission every admin address needs, by its first part. `read` is for
 * looking, `write` for everything else. An address that is not listed is
 * refused, so a new admin route does nothing until somebody decides who may
 * use it (a test compares this table with the real routes).
 */
interface Rule { read: Permission; write: Permission }

const rule = (read: Permission, write: Permission): Rule => ({ read, write });
const USERS = rule('users.read', 'users.manage');
const AGENCIES = rule('agencies.read', 'agencies.manage');
const LISTINGS = rule('listings.read', 'listings.moderate');
const BILLING = rule('billing.read', 'billing.manage');
const PROMOTIONS = rule('promotions.read', 'promotions.manage');
const CONTENT = rule('content.read', 'content.manage');
const SETTINGS = rule('settings.read', 'settings.manage');
const EMAIL = rule('email.read', 'email.manage');
const MARKET = rule('market.read', 'market.manage');
const AUDIT = rule('audit.read', 'audit.read');

const RULES: Readonly<Record<string, Rule>> = {
  stats: rule('admin.dashboard', 'admin.dashboard'),
  config: rule('admin.dashboard', 'settings.manage'),
  'activity-logs': AUDIT,
  users: USERS,
  'super-admin': rule('admin.dashboard', 'users.assignRole'),
  'pending-licenses': USERS,
  'approve-license': USERS,
  'reject-license': USERS,
  agencies: AGENCIES,
  residences: LISTINGS,
  properties: LISTINGS,
  'properties-missing-coords': LISTINGS,
  'fix-coordinates': LISTINGS,
  'sync-property-schema': LISTINGS,
  'archived-listings': LISTINGS,
  'business-listings': LISTINGS,
  'villa-approvals': LISTINGS,
  inquiries: rule('inquiries.read', 'inquiries.manage'),
  subscriptions: BILLING,
  payments: BILLING,
  invoices: BILLING,
  'limit-requests': BILLING,
  'featured-subscriptions': BILLING,
  'discount-codes': PROMOTIONS,
  'ad-banners': PROMOTIONS,
  'promo-slots': PROMOTIONS,
  'site-content': CONTENT,
  'site-settings': SETTINGS,
  'system-settings': SETTINGS,
  'alert-settings': SETTINGS,
  'email-configs': EMAIL,
  'email-templates': EMAIL,
  'test-emails': EMAIL,
  testimonials: CONTENT,
  news: CONTENT,
  articles: CONTENT,
  'villa-destinations': CONTENT,
  'city-showcase': CONTENT,
  'city-photos': CONTENT,
  cities: MARKET,
  'valuation-intelligence': MARKET,
  'listing-sources': rule('feeds.read', 'feeds.manage'),
};

/** `path` is the part behind `/api/admin`. Null means: nobody. */
export const permissionForAdminPath = (method: string, path: string): Permission | null => {
  const parts = path.split('?')[0].split('/').filter(Boolean);
  if (parts[0] === 'users' && (parts[2] === 'role' || parts[2] === 'two-step')) return 'users.assignRole';
  const found = Object.prototype.hasOwnProperty.call(RULES, parts[0] ?? '') ? RULES[parts[0]] : undefined;
  if (!found) return null;
  return method === 'GET' || method === 'HEAD' ? found.read : found.write;
};
