import { create } from 'zustand';
import type { Conversation, Message } from '@/src/shared/types';
import { readBy, unreadFor, withConversation, withMessage, withoutConversation } from '../../domain/conversationList';

interface ConversationsState {
  /** The signed-in user's conversations, loaded at sign-in (empty when signed out). */
  conversations: Conversation[];
  /** A conversation another page asked the inbox to open. */
  activeConversationId: string | null;
}

const EMPTY: ConversationsState = { conversations: [], activeConversationId: null };
const useConversationsStore = create<ConversationsState>()(() => EMPTY);
const change = (fn: (s: ConversationsState) => Partial<ConversationsState>) => useConversationsStore.setState(fn);

/** Every change to the conversation list: plain, stable functions. */
export const conversationActions = {
  /** The list loaded at sign-in. */
  setAll: (conversations: Conversation[]) => change(() => ({ conversations })),
  /** Signed out: no conversations (the inbox request stays, as before). */
  clear: () => change(() => ({ conversations: [] })),
  add: (conversation: Conversation) => change((s) => ({ conversations: withConversation(s.conversations, conversation) })),
  remove: (id: string) => change((s) => ({
    conversations: withoutConversation(s.conversations, id),
    activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
  })),
  setActive: (id: string | null) => change(() => ({ activeConversationId: id })),
  addMessage: (conversationId: string, message: Message) =>
    change((s) => ({ conversations: withMessage(s.conversations, conversationId, message) })),
  markRead: (conversationId: string, userId: string | undefined) =>
    change((s) => ({ conversations: readBy(s.conversations, conversationId, userId) })),
  countUnread: (conversationId: string, forUserId: string) =>
    change((s) => ({ conversations: unreadFor(s.conversations, conversationId, forUserId) })),
};

export const useConversations = (): Conversation[] => useConversationsStore((s) => s.conversations);
export const useActiveConversationId = (): string | null => useConversationsStore((s) => s.activeConversationId);

/** The state now, outside React (socket handlers, tests). */
export const conversationsNow = (): ConversationsState => useConversationsStore.getState();

/** Back to empty (tests). */
export const resetConversations = (): void => useConversationsStore.setState(EMPTY, true);
