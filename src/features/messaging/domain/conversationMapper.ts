import type { Conversation, ConversationParticipant, Property } from '@/src/shared/types';
import { toMessage, type BackendMessage } from './messageMapper';

/** A populated user (or just their id) as the server sends it on a conversation. */
type PersonRow = string | {
  id?: string;
  _id?: string;
  name?: string;
  avatarUrl?: string;
  avatarOptions?: ConversationParticipant['avatarOptions'];
  gender?: ConversationParticipant['gender'];
  role?: string;
  agencyName?: string;
} | null;

/** A conversation as the server sends it: buyer, seller and listing may be populated. */
export interface ConversationRow {
  id?: string;
  _id?: string;
  propertyId?: string | { id?: string; _id?: string } | null;
  buyerId?: PersonRow;
  sellerId?: PersonRow;
  lastMessage?: BackendMessage | null;
  lastMessageAt?: string | number;
  createdAt?: string | number;
  buyerUnreadCount?: number;
  sellerUnreadCount?: number;
}

const idOf = (ref: unknown): string | null => {
  if (!ref) return null;
  if (typeof ref === 'object') {
    const row = ref as { id?: string; _id?: string };
    return row.id || row._id || (ref as unknown as string);
  }
  return ref as string;
};
const populated = (ref: unknown): ref is { id?: string; _id?: string } =>
  !!ref && typeof ref === 'object' && !!((ref as { id?: string }).id || (ref as { _id?: string })._id);

/** Is this a conversation the list can show (the server can send empty rows)? */
export const isUsableConversation = (row: ConversationRow | null | undefined): row is ConversationRow =>
  !!row && !!(row.id || row._id);

/**
 * The server's conversation in the app's shape (same fields as the old
 * `apiService` mapper). A populated listing is mapped with `toProperty`; the
 * thread's messages are loaded separately.
 */
export function toConversation<R>(row: ConversationRow, toProperty: (record: R) => Property): Conversation {
  const property = row.propertyId || null;
  const buyer = row.buyerId || null;
  const seller = row.sellerId || null;
  const person = (p: PersonRow) => (populated(p) ? p as Exclude<PersonRow, string | null> : null);
  const b = person(buyer);
  const s = person(seller);
  return {
    id: (row.id || row._id) as string,
    propertyId: (idOf(property) ?? null) as string,
    property: populated(property) ? toProperty(property as R) : undefined,
    buyerId: (idOf(buyer) ?? null) as string,
    sellerId: (idOf(seller) ?? null) as string,
    buyer: b ? { id: (b.id || b._id) as string, name: b.name, avatarUrl: b.avatarUrl, avatarOptions: b.avatarOptions, gender: b.gender } as ConversationParticipant : undefined,
    seller: s ? {
      id: (s.id || s._id) as string, name: s.name, avatarUrl: s.avatarUrl, avatarOptions: s.avatarOptions,
      gender: s.gender, role: s.role, agencyName: s.agencyName,
    } as ConversationParticipant : undefined,
    messages: [],
    lastMessage: row.lastMessage ? toMessage(row.lastMessage) : undefined,
    lastMessageAt: row.lastMessageAt ? new Date(row.lastMessageAt).getTime() : undefined,
    createdAt: new Date(row.createdAt as string).getTime(),
    isRead: row.buyerUnreadCount === 0 && row.sellerUnreadCount === 0,
    buyerUnreadCount: row.buyerUnreadCount || 0,
    sellerUnreadCount: row.sellerUnreadCount || 0,
  };
}
