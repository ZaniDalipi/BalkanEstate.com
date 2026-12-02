// Conversation API: messaging endpoints, through the shared httpClient
// (bearer token, refresh on 401, CSRF on writes).

import { apiRequest, uploadRequest } from '@/src/infrastructure/api/httpClient';

const auth = { requiresAuth: true } as const;

export class ConversationApiClient {
  async getConversations(): Promise<any> {
    return await apiRequest('/conversations', auth);
  }

  async getConversationById(id: string): Promise<any> {
    return await apiRequest(`/conversations/${id}`, auth);
  }

  async createConversation(data: {
    propertyId: string;
    buyerId: string;
    sellerId: string;
    initialMessage?: string;
  }): Promise<any> {
    return await apiRequest('/conversations', { ...auth, method: 'POST', body: data });
  }

  async sendMessage(conversationId: string, data: {
    senderId: string;
    text?: string;
    imageUrl?: string;
    encryptedMessage?: string;
    encryptedKeys?: Record<string, string>;
    iv?: string;
  }): Promise<any> {
    return await apiRequest(`/conversations/${conversationId}/messages`, { ...auth, method: 'POST', body: data });
  }

  async markAsRead(conversationId: string): Promise<void> {
    await apiRequest(`/conversations/${conversationId}/read`, { ...auth, method: 'PATCH' });
  }

  async deleteConversation(conversationId: string): Promise<void> {
    await apiRequest(`/conversations/${conversationId}`, { ...auth, method: 'DELETE' });
  }

  async uploadMessageImage(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('image', file);
    return await uploadRequest('/conversations/upload-image', formData);
  }

  async getUnreadCount(): Promise<any> {
    return await apiRequest('/conversations/unread-count', auth);
  }
}

export const conversationApiClient = new ConversationApiClient();
