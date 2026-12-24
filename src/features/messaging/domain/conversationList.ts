/** Changes to the signed-in user's conversation list (the inbox and the unread badges). Pure. */
import type { Conversation, Message } from '@/src/shared/types';

const mapOne = (list: Conversation[], id: string, change: (c: Conversation) => Conversation) =>
  list.map((c) => (c.id === id ? change(c) : c));

/** A new conversation goes first; one already listed is kept as it is (same list back). */
export const withConversation = (list: Conversation[], conversation: Conversation): Conversation[] =>
  list.some((c) => c.id === conversation.id) ? list : [conversation, ...list];

export const withoutConversation = (list: Conversation[], id: string): Conversation[] => list.filter((c) => c.id !== id);

/** Adds a message to its conversation, once. */
export const withMessage = (list: Conversation[], conversationId: string, message: Message): Conversation[] =>
  mapOne(list, conversationId, (c) => (c.messages.some((m) => m.id === message.id) ? c : { ...c, messages: [...c.messages, message] }));

/** Read by the user: every message read, and the user's side of the count back to 0. */
export const readBy = (list: Conversation[], conversationId: string, userId: string | undefined): Conversation[] =>
  mapOne(list, conversationId, (c) => {
    const isBuyer = String(c.buyerId) === String(userId);
    return {
      ...c,
      messages: c.messages.map((m) => ({ ...m, isRead: true })),
      buyerUnreadCount: isBuyer ? 0 : c.buyerUnreadCount,
      sellerUnreadCount: !isBuyer ? 0 : c.sellerUnreadCount,
    };
  });

/** One more unread message on the user's side. */
export const unreadFor = (list: Conversation[], conversationId: string, forUserId: string): Conversation[] =>
  mapOne(list, conversationId, (c) => {
    const isBuyer = String(c.buyerId) === String(forUserId);
    return {
      ...c,
      buyerUnreadCount: isBuyer ? (c.buyerUnreadCount || 0) + 1 : c.buyerUnreadCount,
      sellerUnreadCount: !isBuyer ? (c.sellerUnreadCount || 0) + 1 : c.sellerUnreadCount,
    };
  });

/** The unread messages on the user's side across every conversation (the badges). */
export const unreadTotal = (list: Conversation[], userId: string | undefined): number =>
  list.reduce((total, c) => total + ((String(c.buyerId) === String(userId) ? c.buyerUnreadCount : c.sellerUnreadCount) || 0), 0);
