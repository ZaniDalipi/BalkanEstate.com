import type { Conversation, ConversationParticipant, Message, Property } from '@/src/shared/types';
import { isOwnMessage } from './messageMapper';

/** A face and a name for someone in the thread. */
export interface ChatPerson {
  id?: string;
  name: string;
  avatarUrl?: string;
  avatarOptions?: string;
  gender?: ConversationParticipant['gender'];
}

/** Is the signed-in user the buyer here? (`buyerId` only, as the list and header did.) */
export const isBuyerIn = (conversation: Conversation, userId: string | undefined): boolean =>
  String(conversation.buyerId) === String(userId);

/** Is the signed-in user the buyer, using the populated buyer first (as the message list did)? */
const isBuyerByPerson = (conversation: Conversation, userId: string | undefined): boolean =>
  String(conversation.buyer?.id || conversation.buyerId) === String(userId);

/**
 * The seller, from the conversation or else off the property; the two carry the
 * person's id in different places.
 */
export const sellerOf = (conversation: Conversation, property: Property | undefined): ChatPerson => ({
  id: conversation.seller?.id || conversation.sellerId || property?.sellerId,
  name: conversation.seller?.name || property?.seller?.name || 'Seller',
  avatarUrl: conversation.seller?.avatarUrl || property?.seller?.avatarUrl,
  avatarOptions: conversation.seller?.avatarOptions || property?.seller?.avatarOptions,
  gender: conversation.seller?.gender || property?.seller?.gender,
});

export const buyerOf = (conversation: Conversation): ChatPerson => ({
  id: conversation.buyer?.id || conversation.buyerId,
  name: conversation.buyer?.name || 'Buyer',
  avatarUrl: conversation.buyer?.avatarUrl,
  avatarOptions: conversation.buyer?.avatarOptions,
  gender: conversation.buyer?.gender,
});

/** Who wrote a message the signed-in user did not write: the other side of the thread. */
export const authorOf = (conversation: Conversation, property: Property | undefined, userId: string | undefined): ChatPerson =>
  isBuyerByPerson(conversation, userId) ? sellerOf(conversation, property) : buyerOf(conversation);

/** The name for a browser notification about a new message. */
export const notifierName = (conversation: Conversation, property: Property | undefined, userId: string | undefined): string => {
  const other = isBuyerByPerson(conversation, userId)
    ? (conversation.seller || property?.seller)
    : (conversation.buyer || { name: 'User' });
  return other?.name || 'Someone';
};

/** What a list row shows about the last message and the unread counts. */
export interface RowStatus {
  lastMessage: Message | null;
  unreadCount: number;
  hasUnread: boolean;
  lastMessageByMe: boolean;
  /** The other side has read everything I sent. */
  messageRead: boolean;
  timestamp: number | string | undefined;
}

export function rowStatus(conversation: Conversation, userId: string | undefined): RowStatus {
  const lastMessage = conversation.messages && conversation.messages.length > 0
    ? conversation.messages[conversation.messages.length - 1]
    : conversation.lastMessage || null;
  const buyer = isBuyerIn(conversation, userId);
  const unreadCount = buyer ? conversation.buyerUnreadCount : conversation.sellerUnreadCount;
  const theirUnreadCount = buyer ? conversation.sellerUnreadCount : conversation.buyerUnreadCount;
  return {
    lastMessage,
    unreadCount,
    hasUnread: unreadCount > 0,
    lastMessageByMe: lastMessage ? isOwnMessage(lastMessage, userId) : false,
    messageRead: theirUnreadCount === 0,
    timestamp: conversation.lastMessageAt || lastMessage?.timestamp || conversation.createdAt,
  };
}

/** The badge text: the count, capped at "99+". */
export const unreadBadge = (count: number): string => (count > 99 ? '99+' : String(count));
