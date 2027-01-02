/** Shared parts of every authorization rule. The rules themselves live with the module that owns the thing. */
export { allow, deny, denyHidden, enforce, type Decision } from './decision';
export { PERMISSIONS, hasPermission, toActor, type Actor, type Permission } from './permissions';
export { childOf, idOf, isOneOf, ownerOnly, sameId } from './ownership';
export { agencyRoleOf, canRemoveMember, isManager, workScope, type AgencyPeople, type AgencyRole } from './agencyPolicy';
