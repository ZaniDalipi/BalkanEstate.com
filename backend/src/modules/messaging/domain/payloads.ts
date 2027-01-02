import { isPlainObject } from '../../../shared/validation';
import { resolveId } from '../../../shared/utils/idObfuscation';

/** What a browser may send over its connection. Anything else is ignored. */
export const readConversationId = (value: unknown): string | null =>
  typeof value === 'string' && value.length <= 64 ? resolveId(value) : null;

export const readTyping = (value: unknown): { conversationId: string; isTyping: boolean } | null => {
  if (!isPlainObject(value)) return null;
  const conversationId = readConversationId(value.conversationId);
  return conversationId ? { conversationId, isTyping: value.isTyping === true } : null;
};

const MAX_MESSAGE_IDS = 200;

export const readMarkRead = (value: unknown): { conversationId: string; messageIds: string[] } | null => {
  if (!isPlainObject(value) || !Array.isArray(value.messageIds) || value.messageIds.length > MAX_MESSAGE_IDS) return null;
  const conversationId = readConversationId(value.conversationId);
  const messageIds = value.messageIds.filter((id): id is string => typeof id === 'string' && id.length <= 64 && resolveId(id) !== null);
  return conversationId ? { conversationId, messageIds } : null;
};
