import { isAdminRole } from '../../utils/roleChangePolicy';

/** What can be done in the admin area, by subject. */
export const PERMISSIONS = [
  'admin.dashboard',
  'users.read', 'users.manage', 'users.assignRole',
  'agencies.read', 'agencies.manage',
  'listings.read', 'listings.moderate',
  'inquiries.read', 'inquiries.manage',
  'billing.read', 'billing.manage',
  'promotions.read', 'promotions.manage',
  'content.read', 'content.manage',
  'feeds.read', 'feeds.manage',
  'settings.read', 'settings.manage',
  'email.read', 'email.manage',
  'market.read', 'market.manage',
  'audit.read',
  'data.export',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/**
 * Role → permissions. A role that is not here has none.
 *
 * Both admin roles can use the whole panel, as they always could. What sets a
 * super admin apart (giving and taking admin roles, deleting admins) is decided
 * per case in `utils/roleChangePolicy.ts`, because it depends on the target.
 * A narrower staff role is added here as one more line.
 */
const ROLE_PERMISSIONS: Readonly<Record<string, ReadonlySet<Permission>>> = {
  admin: new Set(PERMISSIONS),
  super_admin: new Set(PERMISSIONS),
};

export const hasPermission = (role: string | undefined, permission: Permission): boolean =>
  role !== undefined && Object.prototype.hasOwnProperty.call(ROLE_PERMISSIONS, role) && ROLE_PERMISSIONS[role].has(permission);

/** Permissions follow the account's own role, never the role it is viewing the site as. */
export interface Actor { id: string; role: string; isAdmin: boolean }

export const toActor = (user: { _id: unknown; role: string }): Actor => ({
  id: String(user._id),
  role: user.role,
  isAdmin: isAdminRole(user.role),
});
