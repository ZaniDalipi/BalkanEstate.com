/**
 * messaging: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { deleteConversation, sendChatMessage, sendMessage, uploadChatImage } from './data/conversationApi';
export { createConversation, getConversations, openConversation, removeConversation, postMessage } from './presentation/api/conversations';
export { conversationActions, useConversations, useActiveConversationId, conversationsNow, resetConversations } from './presentation/state/conversationsStore';
export { unreadTotal } from './domain/conversationList';
export type { OutgoingMessage, SentMessage } from './data/conversationApi';
