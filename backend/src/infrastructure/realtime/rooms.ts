import { encodeId } from '../../utils/idObfuscation';
import { getSocketInstance } from '../../utils/socketInstance';

/**
 * Who hears what over the open connections. Everything about one person or one
 * agency goes to that person's own room; only what the public site shows
 * anyway is sent to everybody.
 */
export const userRoom = (userId: unknown): string => `user:${String(userId)}`;
export const conversationRoom = (conversationId: unknown): string => `conversation:${String(conversationId)}`;
export const ADMIN_ROOM = 'staff:admin';

const encoded = (id: string): string => encodeId(id) || id;

export const tellUser = (userId: unknown, event: string, data: unknown): void => {
  getSocketInstance()?.to(userRoom(userId)).emit(event, data);
};

/** Changes to somebody's own account ("you were accepted by …"). The page may know the id in either form. */
export const tellAccount = (userId: unknown, data: unknown): void => {
  const id = String(userId);
  tellUser(id, `user-update-${id}`, data);
  tellUser(id, `user-update-${encoded(id)}`, data);
};

interface AgencyPeople { _id: unknown; ownerId: unknown; admins?: readonly unknown[] }

/** For whoever runs the agency: join requests and other things the public must not see. */
export const tellAgencyManagers = (agency: AgencyPeople, data: unknown): void => {
  const id = String(agency._id);
  for (const person of new Set([agency.ownerId, ...(agency.admins ?? [])].map(String))) {
    tellUser(person, `agency-update-${id}`, data);
    tellUser(person, `agency-update-${encoded(id)}`, data);
  }
};

/** The member list, which the agency's public page shows. Never put more than that page shows in here. */
export const tellAgencyVisitors = (
  agencyId: unknown,
  data: { type: 'member-added' | 'member-removed'; agentId: string; agentName?: string; totalAgents?: number },
): void => {
  const io = getSocketInstance();
  const id = String(agencyId);
  const update = { ...data, agencyId: id };
  io?.emit(`agency-update-${id}`, update);
  io?.emit(`agency-update-${encoded(id)}`, update);
};

/** Closes every open connection of an account, on all its devices. */
export const disconnectUser = (userId: unknown): void => {
  getSocketInstance()?.in(userRoom(userId)).disconnectSockets(true);
};

export const closeConversationRoom = (conversationId: unknown): void => {
  getSocketInstance()?.in(conversationRoom(conversationId)).socketsLeave(conversationRoom(conversationId));
};
