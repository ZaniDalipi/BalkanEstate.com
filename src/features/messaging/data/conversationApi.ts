// The inbox's requests, through the shared HTTP client (bearer token, refresh on
// 401, CSRF on writes). Same paths and bodies as the old `apiService` calls.
import { apiRequest, uploadRequest } from '@/src/infrastructure/api';
import type { Message } from '@/src/shared/types';
import { toMessage, type BackendMessage } from '../domain/messageMapper';

const auth = { requiresAuth: true } as const;

/** The text, photo and encryption fields of a message, as the server takes them. */
export type OutgoingMessage = Pick<Message, 'text' | 'imageUrl' | 'encryptedMessage' | 'encryptedKeys' | 'iv'>;

/** Only the fields that are set are sent. */
export function messageBody(message: Partial<OutgoingMessage>): Partial<OutgoingMessage> {
  const body: Partial<OutgoingMessage> = {};
  if (message.text) body.text = message.text;
  if (message.imageUrl) body.imageUrl = message.imageUrl;
  if (message.encryptedMessage) body.encryptedMessage = message.encryptedMessage;
  if (message.encryptedKeys) body.encryptedKeys = message.encryptedKeys;
  if (message.iv) body.iv = message.iv;
  return body;
}

export interface SentMessage {
  message: Message;
  securityWarnings?: string[];
}

/** A conversation's messages. */
export async function getConversationMessages(conversationId: string, signal?: AbortSignal): Promise<Message[]> {
  const reply = await apiRequest<{ messages: BackendMessage[] }>(`/conversations/${conversationId}`, { ...auth, signal });
  return reply.messages.map(toMessage);
}

/** Sends a message from the inbox. */
export async function sendChatMessage(conversationId: string, message: Partial<OutgoingMessage>): Promise<SentMessage> {
  const reply = await apiRequest<{ message: BackendMessage; securityWarnings?: string[] }>(
    `/conversations/${conversationId}/messages`,
    { ...auth, method: 'POST', body: messageBody(message) },
  );
  return { message: toMessage(reply.message), securityWarnings: reply.securityWarnings };
}

/**
 * Sends a message with an encrypted response (the request agents' "contact" sent
 * through the old `conversations` feature).
 */
export async function sendMessage(conversationId: string, message: Partial<OutgoingMessage>): Promise<SentMessage> {
  const reply = await apiRequest<{ message: BackendMessage; securityWarnings?: string[] }>(
    `/conversations/${conversationId}/messages`,
    { ...auth, method: 'POST', body: messageBody(message), encryptResponse: true },
  );
  return { message: toMessage(reply.message), securityWarnings: reply.securityWarnings };
}

/** Uploads a photo for a message; answers its address. */
export async function uploadChatImage(conversationId: string, image: File): Promise<string> {
  const form = new FormData();
  form.append('image', image);
  const reply = await uploadRequest<{ imageUrl: string }>(`/conversations/${conversationId}/upload-image`, form);
  return reply.imageUrl;
}

/** The safety notice shown above every conversation. */
export async function getSecurityWarning(): Promise<string> {
  return (await apiRequest<{ warning: string }>('/conversations/security-warning')).warning;
}

export async function markConversationRead(conversationId: string): Promise<void> {
  await apiRequest(`/conversations/${conversationId}/read`, { ...auth, method: 'PATCH' });
}
