/** The roles that run the site. Pure, so any module can ask without loading a model. */
const ADMIN_ROLES: readonly string[] = ['admin', 'super_admin'];

export const isAdminRole = (role: string | undefined): boolean => !!role && ADMIN_ROLES.includes(role);
