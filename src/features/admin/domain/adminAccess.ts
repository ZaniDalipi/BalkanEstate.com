/** Who may open the admin panel. */

export type AdminAccess = 'authorized' | 'checking' | 'notAuthenticated' | 'adminAccessRequired';

const ADMIN_ROLES = ['admin', 'super_admin'];

/**
 * The panel's gate for the current session: no access token is refused,
 * the user still loading waits, and only admins and super admins get in.
 */
export const adminAccess = (hasToken: boolean, user: { role?: string } | null | undefined): AdminAccess => {
  if (!hasToken) return 'notAuthenticated';
  if (!user) return 'checking';
  return ADMIN_ROLES.includes(user.role ?? '') ? 'authorized' : 'adminAccessRequired';
};
