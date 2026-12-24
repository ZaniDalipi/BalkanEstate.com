/** users: what other modules may use. */
export {
  decrementSaveCount,
  incrementActiveListings,
  incrementInquiryCount,
  incrementSaveCount,
  incrementViewCount,
  initializeUserStats,
  syncUserStats,
  updateSoldStats,
} from './application/statsUpdater';
export { changeUserRole, claimFirstSuperAdmin, superAdminStatus } from './application/userRoleService';
export { defaultAvatarOptionsForUser } from './domain/defaultAvatar';
export { decideAccountDeletion } from './domain/roleChangePolicy';
export { activityPatternOf, cleanupOldPatterns, isHotHour, trackUserActivity } from './domain/userActivity';
