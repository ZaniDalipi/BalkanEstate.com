import type { useUserManager } from '../../hooks/useUserManager';

/** What a row of the user list needs: its actions and formatters. */
export type UserRowActions = Pick<ReturnType<typeof useUserManager>, 'handleToggleEmailVerification' | 'handleToggleLicenseVerification' | 'formatDate' | 'formatDateTime' | 'getRoleBadgeColor' | 'handleViewUser' | 'handleEditUser' | 'handleDeleteUser'>;
