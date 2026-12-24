import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { Conversation, Message, Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { socketService } from '@/src/infrastructure/realtime/socketService';
import { notificationService } from '@/src/features/notifications';
import { getConversationMessages, getSecurityWarning } from '../../data/conversationApi';
import { isOwnMessage } from '../../domain/messageMapper';
import { notifierName } from '../../domain/participants';
import { playNotificationChime } from '../dom/notificationChime';

/** How long a "typing" signal lasts without a follow-up. */
const TYPING_TIMEOUT_MS = 3000;

export interface ConversationMessages {
  messages: Message[];
  setMessages: Dispatch<SetStateAction<Message[]>>;
  isLoading: boolean;
  securityWarning: string | null;
  isTyping: boolean;
}

/**
 * A conversation's messages: loaded once, then kept current through the socket
 * room (others' messages, chimed and, when the tab is hidden, notified; the
 * echo of one's own is skipped), with the other side's typing signal.
 */
export function useConversationMessages(conversation: Conversation, property: Property | undefined): ConversationMessages {
  const { state, dispatch } = useAppContext();
  const currentUserId = state.currentUser?.id;
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  // The latest values for the socket handlers, so the room is not rejoined when they change.
  const latest = useRef({ conversation, property, dispatch });
  latest.current = { conversation, property, dispatch };

  useEffect(() => {
    const id = conversation.id;
    let typingTimer: ReturnType<typeof setTimeout> | null = null;
    getConversationMessages(id)
      .then(setMessages)
      .catch(() => undefined)
      .finally(() => setIsLoading(false));
    getSecurityWarning().then(setSecurityWarning).catch(() => undefined);
    socketService.joinConversation(id);

    const unsubscribeMessage = socketService.onMessage(id, (message: Message) => {
      // The sender already has the saved copy from the request.
      if (isOwnMessage(message, currentUserId)) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        const { conversation: c, property: p, dispatch: send } = latest.current;
        playNotificationChime();
        if (document.hidden && Notification.permission === 'granted') {
          notificationService.showNotification(`New message from ${notifierName(c, p, currentUserId)}`, {
            body: message.text || '[Image]',
            tag: `msg-${c.id}`,
            requireInteraction: false,
          });
        }
        send({ type: 'ADD_MESSAGE', payload: { conversationId: c.id, message } });
        return [...prev, message];
      });
    });

    const unsubscribeTyping = socketService.onTyping(id, (data) => {
      if (data.userId === currentUserId) return;
      setIsTyping(data.isTyping);
      if (typingTimer) clearTimeout(typingTimer);
      typingTimer = data.isTyping ? setTimeout(() => setIsTyping(false), TYPING_TIMEOUT_MS) : null;
    });

    return () => {
      socketService.leaveConversation(id);
      unsubscribeMessage();
      unsubscribeTyping();
      if (typingTimer) clearTimeout(typingTimer);
    };
  }, [conversation.id, currentUserId]);

  return { messages, setMessages, isLoading, securityWarning, isTyping };
}
