import { useEffect, useRef, type Dispatch } from 'react';
import type { AppAction, Conversation, Message } from '@/types';
import { notificationService } from '@/services/notificationService';
import { socketService } from '@/services/socketService';
import { getConversations } from '@/services/apiService';

/** Who wrote to this person, by name. */
const otherName = (conversation: Conversation | undefined, userId: string): string =>
  (String(conversation?.buyerId) === String(userId) ? conversation?.seller?.name : conversation?.buyer?.name) || 'Someone';

/**
 * Keeps the inbox up to date on every page: the newest message, the unread
 * count, a conversation somebody else just started, and a browser notification
 * when the conversation is not on screen.
 */
export function useIncomingMessages(userId: string | undefined, conversations: Conversation[], dispatch: Dispatch<AppAction>): void {
  const known = useRef(conversations);
  known.current = conversations;

  useEffect(() => {
    if (!userId) return undefined;

    const announce = (conversationId: string, message: Message, conversation?: Conversation): void => {
      notificationService.showNotification(`New message from ${otherName(conversation, userId)}`, {
        body: message.text || '[Image]',
        tag: `msg-${conversationId}`,
        requireInteraction: false,
      });
    };

    return socketService.onAnyMessage(async ({ conversationId, message }) => {
      const isMine = String(message.senderId) === String(userId);
      const isReading = socketService.isReading(conversationId);
      let conversation = known.current.find((c) => c.id === conversationId);

      if (conversation) {
        dispatch({ type: 'ADD_MESSAGE', payload: { conversationId, message } });
        if (!isMine && !isReading) dispatch({ type: 'INCREMENT_CONVERSATION_UNREAD', payload: { conversationId, forUserId: userId } });
      } else {
        // Somebody just started it. The list already carries the message and its unread count.
        conversation = (await getConversations()).find((c) => c.id === conversationId);
        if (conversation) dispatch({ type: 'CREATE_CONVERSATION', payload: conversation });
      }
      if (!isMine && !isReading) announce(conversationId, message, conversation);
    });
  }, [userId, dispatch]);
}
