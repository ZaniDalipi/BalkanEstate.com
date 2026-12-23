// Conversations with their listing mapped by the properties feature (the
// mapper lives there, so this composition sits in presentation).
import { transformBackendProperty, type PropertyRecord } from '@/src/features/properties';
import type { Conversation } from '@/src/shared/types';
import { createConversationRow, getConversationRows } from '../../data/conversationApi';
import { toConversation } from '../../domain/conversationMapper';

const toAppConversation = (row: Parameters<typeof toConversation>[0]): Conversation =>
  toConversation<PropertyRecord>(row, transformBackendProperty);

/** The user's conversations (empty when they can't be loaded). */
export const getConversations = async (): Promise<Conversation[]> => (await getConversationRows()).map(toAppConversation);

/** Opens a conversation about a listing (its id) or with a seller (`{ sellerId }`). */
export const createConversation = async (about: string | { propertyId?: string; sellerId?: string }): Promise<Conversation> =>
  toAppConversation(await createConversationRow(about));
