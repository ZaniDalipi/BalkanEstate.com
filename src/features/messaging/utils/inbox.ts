import type { Conversation, Message } from '@/types';

/** The inbox after a message in one conversation: that one shows it and moves to the top. The same message is added once. */
export const withNewMessage = (conversations: Conversation[], conversationId: string, message: Message): Conversation[] => {
  const conversation = conversations.find((c) => c.id === conversationId);
  if (!conversation || conversation.messages.some((m) => m.id === message.id)) return conversations;
  const updated: Conversation = {
    ...conversation,
    messages: [...conversation.messages, message],
    lastMessage: message,
    lastMessageAt: message.timestamp,
  };
  return [updated, ...conversations.filter((c) => c !== conversation)];
};
