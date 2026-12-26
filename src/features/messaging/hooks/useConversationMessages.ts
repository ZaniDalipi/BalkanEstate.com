import { useCallback, useEffect, useRef, useState } from 'react';
import type { Message } from '@/types';
import { useAppContext } from '@/context/AppContext';
import { socketService } from '@/services/socketService';
import { getConversation, markConversationAsRead, sendMessage, uploadMessageImage } from '@/src/features/conversations/api';
import { addArrived, pendingMessage, settle, withServerThread } from '../utils/thread';
import { playMessageChime } from '../utils/messageChime';

export type SendFailure = 'photo' | 'message';
export type SendResult = { ok: true; redacted: boolean } | { ok: false; reason: SendFailure };

/**
 * The messages of the open conversation. New ones arrive over the open
 * connection; whatever was missed while it was down, or while the tab was in
 * the background, is fetched when it is back. A message of one's own is on
 * screen at once and is confirmed afterwards.
 */
export function useConversationMessages(conversationId: string) {
  const { state, dispatch } = useAppContext();
  const currentUserId = state.currentUser?.id;
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  /** Messages go out one after the other, so they arrive in the order they were written. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    let current = true;
    const load = async (): Promise<void> => {
      try {
        const { messages: fromServer } = await getConversation(conversationId);
        if (!current) return;
        setMessages((thread) => withServerThread(thread, fromServer));
        dispatch({ type: 'MARK_CONVERSATION_AS_READ', payload: conversationId });
      } catch {
        // Tried again on the next connection, or when the tab is opened again.
      } finally {
        if (current) setIsLoading(false);
      }
    };
    const loadWhenVisible = (): void => { if (!document.hidden) void load(); };

    setMessages([]);
    setIsLoading(true);
    void load();
    socketService.joinConversation(conversationId);
    const unsubscribeConnected = socketService.onConnected(() => void load());
    const unsubscribeMessage = socketService.onMessage(conversationId, (message) => {
      // One's own message is already on screen; the answer to the request confirms it.
      if (String(message.senderId) === String(currentUserId)) return;
      setMessages((thread) => addArrived(thread, message));
      playMessageChime();
      if (!document.hidden) markConversationAsRead(conversationId).catch(() => undefined);
    });
    document.addEventListener('visibilitychange', loadWhenVisible);

    return () => {
      current = false;
      socketService.leaveConversation(conversationId);
      unsubscribeConnected();
      unsubscribeMessage();
      document.removeEventListener('visibilitychange', loadWhenVisible);
    };
  }, [conversationId, currentUserId, dispatch]);

  const send = useCallback((text: string, photo?: File): Promise<SendResult> => {
    const preview = photo ? URL.createObjectURL(photo) : undefined;
    const pending = pendingMessage(currentUserId ?? '', text, preview);
    setMessages((thread) => [...thread, pending]);

    const post = async (): Promise<SendResult> => {
      let reason: SendFailure = 'photo';
      try {
        const imageUrl = photo ? await uploadMessageImage(conversationId, photo) : undefined;
        reason = 'message';
        const { message, securityWarnings } = await sendMessage(conversationId, { text, imageUrl });
        setMessages((thread) => settle(thread, pending.id, message));
        dispatch({ type: 'ADD_MESSAGE', payload: { conversationId, message } });
        return { ok: true, redacted: Boolean(securityWarnings?.length) };
      } catch {
        setMessages((thread) => settle(thread, pending.id));
        return { ok: false, reason };
      } finally {
        if (preview) URL.revokeObjectURL(preview);
      }
    };
    const result = queue.current.then(post);
    queue.current = result;
    return result;
  }, [conversationId, currentUserId, dispatch]);

  return { messages, isLoading, send };
}
