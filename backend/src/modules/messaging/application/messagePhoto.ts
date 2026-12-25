import MediaAsset from '../../../models/MediaAsset';
import { AppError } from '../../../shared/http';
import { ownPhotoKey } from '../domain/messageInput';

/**
 * A message may only carry a photo uploaded to the same conversation. The key
 * matters twice: deleting the conversation deletes the photo behind it, and
 * the address is opened by the other person.
 */
export const messagePhoto = async (imageUrl: string | undefined, conversationId: string): Promise<{ imageUrl?: string; imagePublicId?: string }> => {
  if (!imageUrl) return {};
  const key = ownPhotoKey(imageUrl, conversationId);
  const stored = key ? await MediaAsset.exists({ key, kind: 'message', conversationId }) : null;
  if (!key || !stored) throw AppError.badRequest('INVALID_IMAGE', 'Upload the photo to this conversation first', 'imageUrl');
  return { imageUrl, imagePublicId: key };
};
