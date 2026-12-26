import type { IMessage } from '../../../models/Message';
import Conversation from '../../../models/Conversation';
import { userRoom } from '../../../infrastructure/realtime/rooms';
import { sendNewMessageNotification } from '../../../services/emailService';
import { createNotificationWithPush } from '../../../services/engagementService';
import { encodeId } from '../../../utils/idObfuscation';
import { apiLogger } from '../../../utils/logger';
import { getSocketInstance } from '../../../utils/socketInstance';

const PREVIEW_IN_MAIL = 150;
const PREVIEW_IN_APP = 100;

interface Sender { name?: string; avatarUrl?: string }
interface PopulatedPerson { name?: string; email?: string }
interface PopulatedListing { title?: string; address?: string; city?: string; imageUrl?: string; images?: { url?: string }[] }

export interface Delivery {
  conversationId: string;
  buyerId: string;
  sellerId: string;
  recipientId: string;
  sender: Sender;
  message: IMessage;
}

const shorten = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max)}…` : text);
const publicId = (id: string): string => encodeId(id) || id;

/**
 * Shows the message on every open page of both people, whether or not they
 * have this conversation open. Only what the page needs is sent: never the
 * photo's storage key.
 */
export const deliverLive = ({ conversationId, buyerId, sellerId, message }: Delivery): void => {
  getSocketInstance()?.to(userRoom(buyerId)).to(userRoom(sellerId)).emit('message-received', {
    conversationId: publicId(conversationId),
    message: {
      _id: message._id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      text: message.text,
      encryptedMessage: message.encryptedMessage,
      encryptedKeys: message.encryptedKeys,
      iv: message.iv,
      imageUrl: message.imageUrl,
      isRead: message.isRead,
      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
    },
  });
};

const mailRecipient = async ({ conversationId, recipientId, buyerId, sender, message }: Delivery): Promise<void> => {
  const conversation = await Conversation.findById(conversationId)
    .populate('propertyId', 'title images imageUrl city address')
    .populate('buyerId', 'name email')
    .populate('sellerId', 'name email')
    .lean();
  if (!conversation) return;
  const recipient = (recipientId === buyerId ? conversation.buyerId : conversation.sellerId) as unknown as PopulatedPerson | null;
  if (!recipient?.email) return;

  const listing = conversation.propertyId as unknown as PopulatedListing | null;
  await sendNewMessageNotification({
    recipientEmail: recipient.email,
    recipientName: recipient.name || 'User',
    senderName: sender.name || 'A user',
    senderAvatarUrl: sender.avatarUrl,
    messagePreview: shorten(message.text || (message.imageUrl ? '[Image message]' : '[Message]'), PREVIEW_IN_MAIL),
    propertyTitle: listing ? listing.title || `${listing.address}, ${listing.city}` : '',
    propertyAddress: listing?.address ?? '',
    propertyCity: listing?.city ?? '',
    propertyImageUrl: listing?.imageUrl || listing?.images?.[0]?.url,
    conversationUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/inbox`,
  });
};

const notifyRecipient = async ({ conversationId, recipientId, sender, message }: Delivery): Promise<void> => {
  await createNotificationWithPush({
    userId: recipientId,
    type: 'new_message',
    title: `New message from ${sender.name || 'Someone'}`,
    message: message.text ? shorten(message.text, PREVIEW_IN_APP) : '[Image]',
    data: { conversationId: publicId(conversationId) },
  });
};

/**
 * Tells the recipient by notification and by email. Nobody waits for this: a
 * mail server can take many seconds, and the message is already stored and shown.
 */
export const tellRecipient = (delivery: Delivery): void => {
  notifyRecipient(delivery).catch((error: unknown) => apiLogger.error('In-app notification failed:', error));
  mailRecipient(delivery).catch((error: unknown) => apiLogger.error('Error sending email notification:', error));
};
