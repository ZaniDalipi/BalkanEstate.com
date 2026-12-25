import { allow, deny, sameId, type Decision } from '../../../shared/authorization';
import { isAdminRole, USER_ROLES } from '../../../utils/roleChangePolicy';

/** Whose sessions count only after a second step. */
export const needsSecondStep = (user: { role: string }): boolean => isAdminRole(user.role);
export const ROLES_WITH_SECOND_STEP = USER_ROLES.filter((role) => needsSecondStep({ role }));

interface Person { id: string; role: string }

/** Who may take the second step off somebody else's account, for an admin who lost phone and recovery codes. */
export const mayResetSecondStep = (actor: Person, target: Person): Decision => {
  if (actor.role !== 'super_admin') return deny('Only a super admin can reset two-step sign-in');
  if (sameId(actor.id, target.id)) return deny('Change your own two-step sign-in in your account');
  if (!isAdminRole(target.role)) return deny('This account does not use two-step sign-in');
  return allow;
};
