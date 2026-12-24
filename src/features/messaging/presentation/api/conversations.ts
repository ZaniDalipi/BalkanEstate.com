// Conversations with their listing mapped by the properties feature (the
// mapper lives there, so this composition sits in presentation).
import { transformBackendProperty, type PropertyRecord } from '@/src/features/properties';
import type { Conversation } from '@/src/shared/types';
import { createConversationRow, deleteConversation, getConversationRows, sendChatMessage } from '../../data/conversationApi';
import { conversationActions } from '../state/conversationsStore';
import { toConversation } from '../../domain/conversationMapper';

const toAppConversation = (row: Parameters<typeof toConversation>[0]): Conversation =>
  toConversation<PropertyRecord>(row, transformBackendProperty);

/** The user's conversations (empty when they can't be loaded). */
export const getConversations = async (): Promise<Conversation[]> => (await getConversationRows()).map(toAppConversation);

/** Opens a conversation about a listing (its id) or with a seller (`{ sellerId }`). */
export const createConversation = async (about: string | { propertyId?: string; sellerId?: string }): Promise<Conversation> =>
  toAppConversation(await createConversationRow(about));

/** Opens (or finds) a conversation and lists it in the inbox. */
export const openConversation = async (about: string | { propertyId?: string; sellerId?: string }): Promise<Conversation> => {
  const conversation = await createConversation(about);
  conversationActions.add(conversation);
  return conversation;
};

/** Deletes a conversation and drops it from the inbox. */
export const removeConversation = async (conversationId: string): Promise<void> => {
  await deleteConversation(conversationId);
  conversationActions.remove(conversationId);
};

/** Sends a message (text and photo only) and lists the saved copy. */
export const postMessage = async (conversationId: string, message: Parameters<typeof sendChatMessage>[1]): Promise<void> => {
  const result = await sendChatMessage(conversationId, message);
  conversationActions.addMessage(conversationId, result.message);
};
