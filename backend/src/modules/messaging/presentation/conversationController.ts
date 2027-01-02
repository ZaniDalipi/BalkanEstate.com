import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Conversation from '../infrastructure/models/Conversation';
import Message from '../infrastructure/models/Message';
import { Property } from '../../properties/models';
import { Agent } from '../../agencies/models';
import { User, IUser } from '../../users/models';
import { SECURITY_WARNING } from '../domain/messageFilter';
import { compressImageForUpload, uploadMedia, deleteImage } from '../../media';
import { sendNewMessageNotification, createNotificationWithPush } from '../../notifications';
import { getSocketInstance } from '../../../infrastructure/realtime/socketInstance';
import { incrementInquiryCount } from '../../users';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { sanitizeConversation } from '../../properties';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { resolveId, encodeId } from '../../../shared/utils/idObfuscation';
import { closeConversationRoom, conversationRoom } from '../../../infrastructure/realtime/rooms';
import { answerAppError } from '../../../shared/http/coded';
import { messagePhoto } from '../application/messagePhoto';
import { readMessage } from '../domain/messageInput';

const { isValidObjectId } = mongoose;

// @desc    Get user's conversations
// @route   GET /api/conversations
// @access  Private
export const getConversations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    // Find conversations where user is either buyer or seller
    const conversations = await Conversation.find({
      $or: [{ buyerId: String((req.user as IUser)._id) }, { sellerId: String((req.user as IUser)._id) }],
    })
      .populate('propertyId', 'title imageUrl images price city country address propertyType sellerId')
      .populate('buyerId', 'name email phone avatarUrl avatarOptions gender')
      .populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName')
      .sort({ lastMessageAt: -1 });

    // Get last message for ALL conversations in a single aggregation query
    const conversationIds = conversations.map(c => c._id);
    const lastMessages = await Message.aggregate([
      { $match: { conversationId: { $in: conversationIds } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$conversationId', lastMessage: { $first: '$$ROOT' } } },
    ]);

    const lastMessageMap = new Map(
      lastMessages.map(m => [String(m._id), m.lastMessage])
    );

    const conversationsWithMessages = conversations.map(conv => {
      const convObj = { ...conv.toObject(), lastMessage: lastMessageMap.get(String(conv._id)) || null };
      return sanitizeConversation(convObj);
    });

    res.json({ conversations: conversationsWithMessages });
  } catch (error: any) {
    apiLogger.error('Get conversations error:', error);
    res.status(500).json({ message: 'Error fetching conversations' });
  }
};

// @desc    Get single conversation with messages
// @route   GET /api/conversations/:id
// @access  Private
export const getConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const conversation = await Conversation.findById(id)
      .populate('propertyId', 'title imageUrl images price city country address propertyType sellerId')
      .populate('buyerId', 'name email phone avatarUrl avatarOptions gender')
      .populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');

    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found' });
      return;
    }

    // Guard against deleted users: populate returns null if the referenced document no longer exists
    if (!conversation.buyerId || !conversation.sellerId) {
      res.status(404).json({ message: 'Conversation participant no longer exists' });
      return;
    }

    // Check if user is part of conversation
    const isBuyer = conversation.buyerId._id.toString() === String((req.user as IUser)._id).toString();
    const isSeller = conversation.sellerId._id.toString() === String((req.user as IUser)._id).toString();

    if (!isBuyer && !isSeller) {
      res.status(403).json({ message: 'Not authorized to view this conversation' });
      return;
    }

    // Get messages (E2E encrypted, server cannot decrypt)
    const messages = await Message.find({ conversationId: conversation._id })
      .populate('senderId', 'name avatarUrl avatarOptions gender')
      .sort({ createdAt: 1 });

    // Messages remain encrypted, client will decrypt them

    // Mark messages as read + reset unread count atomically
    if (isBuyer) {
      await Promise.all([
        Message.updateMany(
          { conversationId: conversation._id, senderId: conversation.sellerId._id, isRead: false },
          { isRead: true }
        ),
        Conversation.findByIdAndUpdate(conversation._id, { $set: { buyerUnreadCount: 0 } }),
      ]);
    } else {
      await Promise.all([
        Message.updateMany(
          { conversationId: conversation._id, senderId: conversation.buyerId._id, isRead: false },
          { isRead: true }
        ),
        Conversation.findByIdAndUpdate(conversation._id, { $set: { sellerUnreadCount: 0 } }),
      ]);
    }

    res.json({ conversation: sanitizeConversation(conversation.toObject()), messages });
  } catch (error: any) {
    apiLogger.error('Get conversation error:', error);
    res.status(500).json({ message: 'Error fetching conversation' });
  }
};

// @desc    Create or get conversation
// @route   POST /api/conversations
// @access  Private
// Supports two modes:
//   1. Property-based: { propertyId } → conversation about a specific listing
//   2. Direct agent:   { sellerId }   → direct conversation with an agent (no property)
export const createConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const buyerId = String((req.user as IUser)._id);
    const rawPropertyId = req.body?.propertyId;
    const rawSellerId = req.body?.sellerId;
    // Ids are text; an object here would become part of a database query.
    if ([rawPropertyId, rawSellerId].some((id) => id && typeof id !== 'string')) {
      res.status(400).json({ message: 'propertyId and sellerId must be ids' });
      return;
    }

    // ── Mode 1: Property-based conversation ─────────────────────────────────
    if (rawPropertyId) {
      const propertyId = resolveId(rawPropertyId);
      const property = propertyId ? await Property.findById(propertyId) : null;
      if (!property) {
        res.status(404).json({ message: 'Property not found' });
        return;
      }

      if (property.sellerId.toString() === buyerId) {
        res.status(400).json({ message: 'Cannot create conversation with yourself' });
        return;
      }

      let conversation = await Conversation.findOne({
        propertyId,
        buyerId,
        sellerId: property.sellerId,
      })
        .populate('propertyId', 'title imageUrl images price city country address propertyType sellerId')
        .populate('buyerId', 'name email phone avatarUrl avatarOptions gender')
        .populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');

      if (!conversation) {
        conversation = await Conversation.create({
          propertyId,
          buyerId,
          sellerId: property.sellerId,
        });

        property.inquiries += 1;
        await property.save();
        await incrementInquiryCount(String(property.sellerId));

        await conversation.populate('propertyId', 'title images price city country address propertyType sellerId');
        await conversation.populate('buyerId', 'name email phone avatarUrl avatarOptions gender');
        await conversation.populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');
      }

      res.status(201).json({ conversation: sanitizeConversation(conversation.toObject()) });
      return;
    }

    // ── Mode 2: Direct agent conversation (no property) ─────────────────────
    if (rawSellerId) {
      // Resolve the agent/user ID: try User → Agent by ObjectId → Agent by custom agentId
      let sellerUser: IUser | null = null;

      const resolvedId = resolveId(rawSellerId) || (isValidObjectId(rawSellerId) ? rawSellerId : null);

      if (resolvedId) {
        sellerUser = await User.findById(resolvedId);
      }

      if (!sellerUser) {
        // Try Agent document by ObjectId, then get its linked user
        let agentDoc = resolvedId ? await Agent.findById(resolvedId) : null;

        // Fallback: search by custom string agentId field (e.g. "AGT-123")
        if (!agentDoc) {
          agentDoc = await Agent.findOne({ agentId: rawSellerId });
        }

        if (agentDoc?.userId) {
          sellerUser = await User.findById(agentDoc.userId);
        }
      }

      if (!sellerUser) {
        res.status(404).json({ message: 'Agent not found' });
        return;
      }

      if (String(sellerUser._id) === buyerId) {
        res.status(400).json({ message: 'Cannot create conversation with yourself' });
        return;
      }

      const sellerId = String(sellerUser._id);

      // Return existing direct conversation if one already exists
      let conversation = await Conversation.findOne({
        propertyId: { $exists: false },
        buyerId,
        sellerId,
      })
        .populate('buyerId', 'name email phone avatarUrl avatarOptions gender')
        .populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');

      if (!conversation) {
        // Also check without the $exists constraint (propertyId may be null/undefined)
        conversation = await Conversation.findOne({
          propertyId: null,
          buyerId,
          sellerId,
        })
          .populate('buyerId', 'name email phone avatarUrl avatarOptions gender')
          .populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');
      }

      if (!conversation) {
        conversation = await Conversation.create({
          buyerId,
          sellerId,
          // no propertyId — direct conversation
        });

        await incrementInquiryCount(sellerId);

        await conversation.populate('buyerId', 'name email phone avatarUrl avatarOptions gender');
        await conversation.populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');
      }

      res.status(201).json({ conversation: sanitizeConversation(conversation.toObject()) });
      return;
    }

    // ── Neither propertyId nor sellerId provided ─────────────────────────────
    res.status(400).json({ message: 'Either propertyId or sellerId is required' });
  } catch (error: any) {
    apiLogger.error('Create conversation error:', error);
    res.status(500).json({ message: 'Error creating conversation' });
  }
};

// @desc    Send message
// @route   POST /api/conversations/:id/messages
// @access  Private
export const sendMessage = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const input = readMessage(req.body);
    const { imageUrl } = input;
    const text = input.content && 'text' in input.content ? input.content.text : undefined;

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found' });
      return;
    }

    // Check if user is part of conversation
    const isBuyer = conversation.buyerId.toString() === String((req.user as IUser)._id).toString();
    const isSeller = conversation.sellerId.toString() === String((req.user as IUser)._id).toString();

    if (!isBuyer && !isSeller) {
      res.status(403).json({ message: 'Not authorized to send message' });
      return;
    }

    // Capture recipient ID before any populate calls change the field type
    const recipientObjectId = isBuyer ? conversation.sellerId : conversation.buyerId;

    // Create message (E2E encrypted or plain text)
    // If text is provided, it will be sanitized by pre-save hook
    const message = await Message.create({
      conversationId: conversation._id,
      senderId: String((req.user as IUser)._id),
      ...(await messagePhoto(imageUrl, id)),
      ...input.content,
    });

    // Update conversation atomically (avoids race condition on concurrent messages)
    const unreadField = isBuyer ? 'sellerUnreadCount' : 'buyerUnreadCount';
    await Conversation.findByIdAndUpdate(conversation._id, {
      $set: { lastMessageAt: new Date() },
      $inc: { [unreadField]: 1 },
    });

    await message.populate('senderId', 'name avatarUrl avatarOptions gender');

    // Send email notification to recipient
    try {
      // Populate conversation with property and user details
      await conversation.populate('propertyId', 'title images price city country address propertyType sellerId');
      await conversation.populate('buyerId', 'name email');
      await conversation.populate('sellerId', 'name email');

      const sender = req.user as IUser;
      const recipient = (isBuyer ? conversation.sellerId : conversation.buyerId) as any;
      const property = conversation.propertyId as any;

      // Only send email if recipient has an email
      if (recipient && recipient.email) {
        const messageText = text || (imageUrl ? '[Image message]' : '[Message]');
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

        await sendNewMessageNotification({
          recipientEmail: recipient.email as string,
          recipientName: (recipient.name as string) || 'User',
          senderName: sender.name || 'A user',
          senderAvatarUrl: sender.avatarUrl,
          messagePreview: messageText.substring(0, 150) + (messageText.length > 150 ? '...' : ''),
          propertyTitle: property ? (property.title || `${property.address}, ${property.city}`) : '',
          propertyAddress: property ? (property.address as string) : '',
          propertyCity: property ? (property.city as string) : '',
          propertyImageUrl: property ? (property.imageUrl || (property.images && property.images[0]?.url)) : undefined,
          conversationUrl: `${frontendUrl}/inbox`,
        });
      }
    } catch (emailError) {
      apiLogger.error('Error sending email notification:', emailError);
      // Don't fail the request if email fails
    }

    // Emit WebSocket event to conversation room for real-time delivery
    const io = getSocketInstance();
    if (io) {
      const rawConversationId = String((conversation as any)._id);

      // SECURITY: Only send safe message fields — exclude imagePublicId (internal storage key) and __v
      const safeMessage = {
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
      };

      // Rooms are keyed by raw hex; emit encoded ID so frontend handlers can match
      io.to(conversationRoom(rawConversationId)).emit('message-received', {
        conversationId: encodeId(rawConversationId) || rawConversationId,
        message: safeMessage,
      });

      apiLogger.info(`📨 Emitted message to conversation room: ${rawConversationId}`);
    }

    // Create in-app + push notification for the recipient (fire-and-forget)
    try {
      const sender = req.user as IUser;
      const senderName = sender.name || 'Someone';
      const messagePreview = text ? text.substring(0, 100) + (text.length > 100 ? '…' : '') : '[Image]';
      const rawConvId = String((conversation as any)._id);

      createNotificationWithPush({
        userId: recipientObjectId,
        type: 'new_message',
        title: `New message from ${senderName}`,
        message: messagePreview,
        data: { conversationId: encodeId(rawConvId) || rawConvId },
      }).catch((err: any) => {
        apiLogger.error('In-app notification failed:', err);
      });
    } catch {
      // Non-blocking — never fail the request over a notification error
    }

    // Include security warnings if any (from server-side filtering)
    const response: any = { message };
    if (message.hadSensitiveInfo && message.securityWarnings && message.securityWarnings.length > 0) {
      response.securityWarnings = message.securityWarnings;
    }

    res.status(201).json(response);
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    apiLogger.error('Send message error:', error);
    res.status(500).json({ message: 'Error sending message' });
  }
};

// @desc    Upload image for message
// @route   POST /api/conversations/:id/upload-image
// @access  Private
export const uploadMessageImage = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: 'No image file provided' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found' });
      return;
    }

    // Check if user is part of conversation
    const isBuyer = conversation.buyerId.toString() === String((req.user as IUser)._id).toString();
    const isSeller = conversation.sellerId.toString() === String((req.user as IUser)._id).toString();

    if (!isBuyer && !isSeller) {
      res.status(403).json({ message: 'Not authorized' });
      return;
    }

    // Phone photos arrive at 3–8 MB; a chat image never needs more than 1600px.
    let compressed: Buffer;
    try {
      compressed = await compressImageForUpload(req.file.buffer, { maxWidth: 1600, maxHeight: 1600, quality: 80 });
    } catch {
      res.status(400).json({ message: 'The file is not a valid image' });
      return;
    }

    // messages/{conversationId}/{photoId} — indexed in MediaAsset by conversation
    const stored = await uploadMedia(
      compressed,
      'message',
      { conversationId: String(conversation._id), userId: String((req.user as IUser)._id) },
      { maxWidth: 1600, maxHeight: 1600, quality: 80 }
    );
    apiLogger.info(`📸 Message image uploaded: ${stored.publicId}`);
    res.json({ imageUrl: stored.url, publicId: stored.publicId });
  } catch (error: any) {
    apiLogger.error('Upload message image error:', error);
    res.status(500).json({ message: 'Error uploading image' });
  }
};

// @desc    Get security warning
// @route   GET /api/conversations/security-warning
// @access  Public
export const getSecurityWarning = async (
  req: Request,
  res: Response
): Promise<void> => {
  res.json({ warning: SECURITY_WARNING });
};

// @desc    Get public keys for conversation participants
// @route   GET /api/conversations/:id/public-keys
// @access  Private
export const getConversationPublicKeys = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found' });
      return;
    }

    // Check if user is part of conversation
    const isBuyer = conversation.buyerId.toString() === String((req.user as IUser)._id).toString();
    const isSeller = conversation.sellerId.toString() === String((req.user as IUser)._id).toString();

    if (!isBuyer && !isSeller) {
      res.status(403).json({ message: 'Not authorized' });
      return;
    }

    // Get public keys for both participants
    const buyer = await User.findById(conversation.buyerId).select('publicKey');
    const seller = await User.findById(conversation.sellerId).select('publicKey');

    res.json({
      publicKeys: {
        [String(conversation.buyerId)]: buyer?.publicKey || null,
        [String(conversation.sellerId)]: seller?.publicKey || null,
      },
    });
  } catch (error: any) {
    apiLogger.error('Get conversation public keys error:', error);
    res.status(500).json({ message: 'Error getting public keys' });
  }
};

// @desc    Mark conversation as read
// @route   PATCH /api/conversations/:id/read
// @access  Private
export const markAsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found' });
      return;
    }

    // Check if user is part of conversation
    const isBuyer = conversation.buyerId.toString() === String((req.user as IUser)._id).toString();
    const isSeller = conversation.sellerId.toString() === String((req.user as IUser)._id).toString();

    if (!isBuyer && !isSeller) {
      res.status(403).json({ message: 'Not authorized' });
      return;
    }

    // Mark messages as read + reset unread count atomically
    if (isBuyer) {
      await Promise.all([
        Message.updateMany(
          { conversationId: conversation._id, senderId: conversation.sellerId, isRead: false },
          { isRead: true }
        ),
        Conversation.findByIdAndUpdate(conversation._id, { $set: { buyerUnreadCount: 0 } }),
      ]);
    } else {
      await Promise.all([
        Message.updateMany(
          { conversationId: conversation._id, senderId: conversation.buyerId, isRead: false },
          { isRead: true }
        ),
        Conversation.findByIdAndUpdate(conversation._id, { $set: { sellerUnreadCount: 0 } }),
      ]);
    }

    res.json({ message: 'Marked as read' });
  } catch (error: any) {
    apiLogger.error('Mark as read error:', error);
    res.status(500).json({ message: 'Error marking as read' });
  }
};

// @desc    Delete a conversation
// @route   DELETE /api/conversations/:id
// @access  Private
export const deleteConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      res.status(404).json({ message: 'Conversation not found' });
      return;
    }

    // Check if user is part of this conversation
    const userId = String((req.user as IUser)._id);
    const isBuyer = String(conversation.buyerId) === userId;
    const isSeller = String(conversation.sellerId) === userId;

    if (!isBuyer && !isSeller) {
      res.status(403).json({ message: 'Not authorized to delete this conversation' });
      return;
    }

    // Get all messages with images to delete from storage
    const messagesWithImages = await Message.find({
      conversationId: conversation._id,
      imagePublicId: { $exists: true, $ne: null },
    }).select('imagePublicId');

    // Delete images from storage
    if (messagesWithImages.length > 0) {
      apiLogger.info(`🗑️  Deleting ${messagesWithImages.length} stored images...`);

      const deletePromises = messagesWithImages.map(async (message) => {
        try {
          await deleteImage(message.imagePublicId!);
        } catch (error) {
          apiLogger.error(`❌ Failed to delete image ${message.imagePublicId}:`, error);
          // Continue even if some images fail to delete
        }
      });

      await Promise.all(deletePromises);
    }

    // Delete all messages in the conversation
    await Message.deleteMany({ conversationId: conversation._id });

    // Delete the conversation
    await Conversation.findByIdAndDelete(id);
    closeConversationRoom(id);

    apiLogger.info(`🗑️  Deleted conversation ${id} and ${messagesWithImages.length} images`);

    res.json({ message: 'Conversation deleted' });
  } catch (error: any) {
    apiLogger.error('Delete conversation error:', error);
    res.status(500).json({ message: 'Error deleting conversation' });
  }
};
