import type { Message, User } from '../../../shared/types/models';

/** The sender's id, whether the server sent the id or the populated user. */
export const senderIdOf = (message: Message): unknown => {
  const sender: unknown = message.senderId;
  if (typeof sender === 'object' && sender !== null) {
    const s = sender as { _id?: unknown; id?: unknown };
    return s._id || s.id;
  }
  return sender;
};

/** A user-update socket event (agency joined or left). */
export interface UserUpdateEvent {
  type?: string;
  user?: { agencyId?: string | null; agencyName?: string } | null;
  agency?: { name?: string } | null;
  message?: string;
  subscription?: User['subscription'];
  subscriptionRevoked?: boolean;
}

/** What an agency event changes on the signed-in user, or null for other events. */
export const userChangeFor = (data: UserUpdateEvent): Partial<User> | null => {
  if (!data.user) return null;
  if (data.type === 'agency-joined') {
    return { agencyId: data.user.agencyId, agencyName: data.user.agencyName } as Partial<User>;
  }
  if (data.type === 'agency-left') {
    return {
      agencyId: null,
      agencyName: 'Independent Agent',
      ...(data.subscription ? { subscription: data.subscription } : {}),
    } as Partial<User>;
  }
  return null;
};
