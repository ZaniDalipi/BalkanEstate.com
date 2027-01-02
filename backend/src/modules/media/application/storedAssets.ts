import MediaAsset from '../infrastructure/models/MediaAsset';

/** Whether a photo was uploaded into this conversation (and so may be sent in it). */
export const isStoredMessagePhoto = async (key: string, conversationId: string): Promise<boolean> =>
  (await MediaAsset.exists({ key, kind: 'message', conversationId })) !== null;
