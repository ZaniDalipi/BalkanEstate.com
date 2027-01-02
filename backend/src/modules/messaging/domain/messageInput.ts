import { bad, good, isPlainObject, optional, readFields, text, type Reader } from '../../../shared/validation';
import { AppError } from '../../../shared/http/coded';

export const MAX_MESSAGE_LENGTH = 5_000;
/** The same text after encryption and base64. */
const MAX_ENCRYPTED_LENGTH = 40_000;

/** One wrapped key per reader: the two people in the conversation, with room for their other devices. */
const wrappedKeys = (): Reader<Record<string, string>> => (raw) => {
  if (!isPlainObject(raw)) return bad('must be an object');
  const entries = Object.entries(raw);
  const valid = entries.length > 0 && entries.length <= 10 &&
    entries.every(([id, key]) => /^[A-Za-z0-9_-]{1,64}$/.test(id) && typeof key === 'string' && key.length <= 2_048);
  return valid ? good(raw as Record<string, string>) : bad('has invalid keys');
};

export interface MessageInput {
  content?: { text: string } | { encryptedMessage: string; encryptedKeys: Record<string, string>; iv: string };
  imageUrl?: string;
}

/** What somebody may send into a conversation. `imagePublicId` is never read: the server knows which photo it stored. */
export const readMessage = (body: unknown): MessageInput => {
  const input = readFields(body, {
    text: optional(text({ max: MAX_MESSAGE_LENGTH, trim: false })),
    encryptedMessage: optional(text({ max: MAX_ENCRYPTED_LENGTH })),
    encryptedKeys: optional(wrappedKeys()),
    iv: optional(text({ max: 128 })),
    imageUrl: optional(text({ max: 1_000 })),
  });
  const { encryptedMessage, encryptedKeys, iv, imageUrl } = input;
  const content = encryptedMessage && encryptedKeys && iv ? { encryptedMessage, encryptedKeys, iv }
    : input.text ? { text: input.text } : undefined;
  if (!content && !imageUrl) throw AppError.badRequest('EMPTY_MESSAGE', 'Message content is required');
  return { content, imageUrl };
};

/** The photo's key inside an address, when it is one of this conversation's own uploads. */
export const ownPhotoKey = (imageUrl: string, conversationId: string): string | null => {
  const match = /(messages\/[a-fA-F0-9]{24}\/[A-Za-z0-9_-]+)(?:\/[^/?#]*)?$/.exec(imageUrl.split(/[?#]/)[0]);
  return match && match[1].startsWith(`messages/${conversationId}/`) ? match[1] : null;
};
