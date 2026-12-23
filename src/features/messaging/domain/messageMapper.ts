import type { Message } from '@/src/shared/types';

/** A message as the server sends it: the sender may be an id or a populated user. */
export interface BackendMessage {
  id?: string;
  _id?: string;
  senderId?: string | { id?: string; _id?: string } | null;
  text?: string;
  imageUrl?: string;
  encryptedMessage?: string;
  encryptedKeys?: Record<string, string>;
  iv?: string;
  createdAt?: string | number;
  isRead?: boolean;
}

/** The sender's id, whether the server sent an id or a populated user. */
export function senderIdOf(sender: unknown): string | null {
  if (sender === null || sender === undefined) return null;
  if (typeof sender === 'object') {
    const person = sender as { id?: string; _id?: string };
    return person._id || person.id || null;
  }
  return String(sender);
}

/** The server's message in the app's shape (same fields as the old `apiService` mapper). */
export function toMessage(backend: BackendMessage): Message {
  const sender = backend.senderId || null;
  const senderId = sender && typeof sender === 'object' ? sender.id || sender._id || null : sender;
  return {
    id: (backend.id || backend._id) as string,
    senderId: senderId as string,
    text: backend.text,
    imageUrl: backend.imageUrl,
    encryptedMessage: backend.encryptedMessage,
    encryptedKeys: backend.encryptedKeys,
    iv: backend.iv,
    timestamp: new Date(backend.createdAt as string).getTime(),
    isRead: backend.isRead as boolean,
  };
}

/** Did `userId` write this message? Ids are compared as text. */
export const isOwnMessage = (message: Pick<Message, 'senderId'>, userId: string | undefined): boolean =>
  String(senderIdOf(message.senderId)) === String(userId);
