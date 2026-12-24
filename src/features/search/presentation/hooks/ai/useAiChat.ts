import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AiSearchQuery, ChatMessage, Property } from '@/src/shared/types/models';
import { getAiChatResponse } from '@/src/infrastructure/ai/geminiService';

export interface AiLimitInfo { limit: number; used: number; remaining: number; resetDate: string }

interface LimitError { statusCode: number; details: AiLimitInfo }
const isLimitError = (error: unknown): error is LimitError => {
  const e = error as Partial<LimitError> | null;
  return e?.statusCode === 429 && !!e.details;
};

/**
 * One conversation with the assistant (`POST /ai/chat` through the AI
 * service). Each message starts over: the previous search is cleared and
 * `onSendStart` runs. The reply is added to the history and read aloud; when
 * it carries a final search, that becomes `finalQuery`. A 429 with details
 * opens the message-limit dialog; any other failure adds the connection error.
 */
export function useAiChat({ history, onHistoryChange, properties, input, setInput, clearInterim, speak, onSendStart }: {
  history: ChatMessage[];
  onHistoryChange: (history: ChatMessage[]) => void;
  properties: Property[];
  input: string;
  setInput: (value: string) => void;
  clearInterim: () => void;
  speak: (text: string) => void;
  onSendStart: () => void;
}) {
  const { t } = useTranslation(['search']);
  const [isSearching, setIsSearching] = useState(false);
  const [finalQuery, setFinalQuery] = useState<AiSearchQuery | null>(null);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [limitInfo, setLimitInfo] = useState<AiLimitInfo | null>(null);

  const send = useCallback(async (overrideText?: string) => {
    const text = overrideText || input.trim();
    if (!text) return;
    const newHistory: ChatMessage[] = [...history, { sender: 'user', text }];
    onHistoryChange(newHistory);
    setInput('');
    clearInterim();
    setIsSearching(true);
    setFinalQuery(null);
    onSendStart();
    try {
      const result = await getAiChatResponse(newHistory, properties);
      onHistoryChange([...newHistory, { sender: 'ai', text: result.responseMessage }]);
      if (result.isFinalQuery && result.searchQuery) setFinalQuery(result.searchQuery);
      speak(result.responseMessage);
    } catch (error: unknown) {
      if (isLimitError(error)) {
        const { limit, used, remaining, resetDate } = error.details;
        setLimitInfo({ limit, used, remaining, resetDate });
        setShowLimitModal(true);
        onHistoryChange([...newHistory, { sender: 'ai', text: t('ai.limitReached.chatMessage', { limit }) }]);
      } else {
        onHistoryChange([...newHistory, { sender: 'ai', text: t('ai.connectionError') }]);
      }
    } finally {
      setIsSearching(false);
    }
  }, [input, history, properties, onHistoryChange, setInput, clearInterim, onSendStart, t, speak]);

  return {
    send, isSearching, finalQuery, limitInfo, showLimitModal,
    closeLimitModal: () => setShowLimitModal(false),
  };
}
