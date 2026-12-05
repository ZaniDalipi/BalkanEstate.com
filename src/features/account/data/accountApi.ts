/** My Account's own requests: avatar, deleting the account, the agent record and the viewing badge. */
import { apiRequest, uploadRequest } from '@/src/infrastructure/api';
import { encryptSensitiveFields } from '@/src/infrastructure/api/payloadEncryption';
import type { User } from '@/src/shared/types';
import type { AgentRecord } from '../domain/agentProfileForm';
import type { AvatarOptions } from '../domain/avatarOptions';

/** The user record the server answers with. */
export type AccountUserReply = User;

/** Uploads a photo as the avatar; the server clears any built avatar. */
export const uploadAvatar = async (file: File): Promise<AccountUserReply> => {
  const form = new FormData();
  form.append('avatar', file);
  return (await uploadRequest<{ user: AccountUserReply }>('/auth/upload-avatar', form)).user;
};

/** Saves a built avatar; the server clears any uploaded photo. */
export const saveAvatarOptions = async (avatarOptions: AvatarOptions): Promise<AccountUserReply> =>
  (await apiRequest<{ user: AccountUserReply }>('/auth/save-avatar-options', {
    method: 'POST', body: { avatarOptions }, requiresAuth: true,
  })).user;

/** Deletes the account for good; the password (when the account has one) travels encrypted. */
export const deleteAccount = async (password: string | null): Promise<void> => {
  const body = password !== null ? await encryptSensitiveFields({ password }, ['password']) : {};
  await apiRequest('/auth/delete-account', { method: 'POST', body, requiresAuth: true });
};

/** The agent record of a user, with the professional fields the profile edits; null when there is none. */
export const getAgentByUser = async (userId: string): Promise<AgentRecord | null> =>
  (await apiRequest<{ agent?: AgentRecord }>(`/agents/user/${userId}`, { requiresAuth: true })).agent ?? null;

/** How many notifications of these types are unread. */
export const getUnreadCountByTypes = async (types: string[]): Promise<number> =>
  (await apiRequest<{ count?: number }>(`/notifications/unread-count-by-types?types=${types.join(',')}`, { requiresAuth: true })).count || 0;

export const markReadByTypes = async (types: string[]): Promise<void> => {
  await apiRequest('/notifications/read-by-types', { method: 'PATCH', body: { types }, requiresAuth: true });
};
