import { useEffect, useState } from 'react';
import { socketService } from '@/services/socketService';

const FORGET_AFTER_MS = 3_000;

/** Whether the other person is typing right now. */
export function useTypingIndicator(conversationId: string, currentUserId?: string): boolean {
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = socketService.onTyping(conversationId, (data) => {
      if (data.userId === currentUserId) return;
      clearTimeout(timer);
      setIsTyping(data.isTyping);
      if (data.isTyping) timer = setTimeout(() => setIsTyping(false), FORGET_AFTER_MS);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
      setIsTyping(false);
    };
  }, [conversationId, currentUserId]);

  return isTyping;
}
