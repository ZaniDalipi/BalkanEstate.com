import { useEffect, useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { conversationActions, useActiveConversationId, useConversations } from '../state/conversationsStore';
import { shouldAutoSelect } from '../../domain/inboxLayout';
import { usePhoneWidth } from './usePhoneWidth';

/** How long the app's "open this conversation" request is kept after it is honoured. */
const HANDOFF_CLEAR_MS = 100;

/**
 * Which conversation is open: the one the app asks for (then the request is
 * cleared), else the first one on wider screens. Also loads homes to feature
 * when the inbox is empty.
 */
export function useInboxSelection() {
  const { state, fetchProperties } = useAppContext();
  const { properties, isAuthenticated, isLoadingProperties } = state;
  const conversations = useConversations();
  const activeConversationId = useActiveConversationId();
  const isPhone = usePhoneWidth();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && conversations.length === 0 && properties.length === 0 && !isLoadingProperties) {
      fetchProperties();
    }
  }, [isAuthenticated, conversations.length, properties.length, isLoadingProperties, fetchProperties]);

  useEffect(() => {
    if (!activeConversationId || !conversations.some((c) => c.id === activeConversationId)) return;
    setSelectedId(activeConversationId);
    const timer = setTimeout(() => conversationActions.setActive(null), HANDOFF_CLEAR_MS);
    return () => clearTimeout(timer);
  }, [activeConversationId, conversations]);

  useEffect(() => {
    if (shouldAutoSelect(isPhone, selectedId, conversations.length, activeConversationId)) {
      setSelectedId(conversations[0].id);
    }
  }, [isPhone, selectedId, conversations, activeConversationId]);

  return {
    isPhone,
    selectedId,
    setSelectedId,
    selected: conversations.find((c) => c.id === selectedId) || null,
  };
}
