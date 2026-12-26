import type { Message } from '@/types';

type PersonOnServer = string | { id?: string; _id?: string } | null | undefined;

/** A message as the server sends it, over HTTP and over the open connection alike. */
export interface MessageOnServer {
  id?: string;
  _id?: string;
  senderId?: PersonOnServer;
  text?: string;
  imageUrl?: string;
  encryptedMessage?: string;
  encryptedKeys?: Record<string, string>;
  iv?: string;
  createdAt?: string | number | Date;
  isRead?: boolean;
}

const personId = (person: PersonOnServer): string => {
  if (!person) return '';
  return typeof person === 'string' ? person : person.id || person._id || '';
};

export const messageFromServer = (raw: MessageOnServer): Message => ({
  id: raw.id || raw._id || '',
  senderId: personId(raw.senderId),
  text: raw.text,
  imageUrl: raw.imageUrl,
  encryptedMessage: raw.encryptedMessage,
  encryptedKeys: raw.encryptedKeys,
  iv: raw.iv,
  timestamp: new Date(raw.createdAt ?? Date.now()).getTime(),
  isRead: raw.isRead ?? false,
});
