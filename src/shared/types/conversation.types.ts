// Conversation/Messaging domain types

import { Property } from './property.types';

export interface Message {
  id: string;
  senderId: string;
  text?: string;
  imageUrl?: string;
  // E2E Encryption fields
  encryptedMessage?: string;
  encryptedKeys?: Record<string, string>;
  iv?: string;
  timestamp: number;
  isRead: boolean;
}

export interface ConversationParticipant {
  id: string;
  name: string;
  avatarUrl?: string;
  /** DiceBear customisation JSON, so a participant with no photo still has a face. */
  avatarOptions?: string;
  gender?: 'male' | 'female' | 'other';
  role?: string;
  agencyName?: string;
}

export interface Conversation {
  id: string;
  /** Absent for a direct conversation with an agent or seller. */
  propertyId?: string;
  property?: Property;
  buyerId: string;
  sellerId: string;
  buyer?: ConversationParticipant;
  seller?: ConversationParticipant;
  participants?: string[];
  messages: Message[];
  lastMessage?: Message;
  /** When the last message was sent (the list sorts and labels by it). */
  lastMessageAt?: string | number;
  createdAt: number;
  isRead: boolean;
  buyerUnreadCount: number;
  sellerUnreadCount: number;
  unreadCount?: number; // Generic unread count for current user
  status?: 'active' | 'archived' | 'deleted';
}
