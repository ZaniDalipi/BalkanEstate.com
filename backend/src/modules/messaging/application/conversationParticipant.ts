import Conversation from '../infrastructure/models/Conversation';
import { isOneOf } from '../../../shared/authorization';

/** Missing and foreign conversations look the same to the caller. */
export const isConversationParticipant = async (conversationId: string, userId: string): Promise<boolean> => {
  const conversation = await Conversation.findById(conversationId).select('buyerId sellerId').lean();
  return conversation !== null && isOneOf(userId, [conversation.buyerId, conversation.sellerId]);
};
