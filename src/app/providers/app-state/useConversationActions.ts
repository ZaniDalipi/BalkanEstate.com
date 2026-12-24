import { Dispatch, useCallback, useMemo } from 'react';
import type { AppAction, Message } from '../../../shared/types/models';
import {
  createConversation as apiCreateConversation,
  deleteConversation as apiDeleteConversation,
  sendChatMessage as apiSendMessage,
} from '../../../features/messaging';

export type ConversationTarget = string | { propertyId?: string; sellerId?: string };

/** Starting, deleting and writing in the conversations held in the app state. */
export const useConversationActions = (dispatch: Dispatch<AppAction>) => {
  const createConversation = useCallback(async (target: ConversationTarget) => {
    const conversation = await apiCreateConversation(target);
    dispatch({ type: 'CREATE_CONVERSATION', payload: conversation });
    return conversation;
  }, [dispatch]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    await apiDeleteConversation(conversationId);
    dispatch({ type: 'DELETE_CONVERSATION', payload: conversationId });
  }, [dispatch]);

  const sendMessage = useCallback(async (conversationId: string, message: Message) => {
    const result = await apiSendMessage(conversationId, message);
    dispatch({ type: 'ADD_MESSAGE', payload: { conversationId, message: result.message } });
  }, [dispatch]);

  return useMemo(() => ({ createConversation, deleteConversation, sendMessage }), [createConversation, deleteConversation, sendMessage]);
};
