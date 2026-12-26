import type { Message } from '@/types';

/** A message that is on screen but not confirmed by the server yet. */
const PENDING = 'temp-';
let sequence = 0;

export const isPending = (message: Message): boolean => message.id.startsWith(PENDING);

export const pendingMessage = (senderId: string, text: string, imageUrl?: string): Message => ({
  id: `${PENDING}${Date.now()}-${(sequence += 1)}`,
  senderId,
  text,
  imageUrl,
  timestamp: Date.now(),
  isRead: false,
});

const has = (thread: readonly Message[], id: string): boolean => thread.some((message) => message.id === id);

/** Adds a message that arrived live, once. */
export const addArrived = (thread: Message[], message: Message): Message[] =>
  has(thread, message.id) ? thread : [...thread, message];

/** The server confirmed (or, without `sent`, refused) a pending message. */
export const settle = (thread: Message[], pendingId: string, sent?: Message): Message[] =>
  sent && !has(thread, sent.id)
    ? thread.map((message) => (message.id === pendingId ? sent : message))
    : thread.filter((message) => message.id !== pendingId);

/** What the server has now, plus what is still on its way there. */
export const withServerThread = (thread: Message[], fromServer: Message[]): Message[] =>
  [...fromServer, ...thread.filter(isPending)];
