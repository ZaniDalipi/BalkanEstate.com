/**
 * Image storage for articles and news covers, through the shared media
 * service (Cloudflare R2). Loaded lazily, as the former handlers did, so the
 * module does not load the storage client until an image is touched.
 */
import { adminLogger } from '../../../infrastructure/logging/logger';

const media = () => import('../../../services/mediaService');

export const mediaGateway = {
  /** Never throws (the media service swallows storage errors). */
  async deleteImage(publicId: string): Promise<void> {
    await (await media()).deleteImage(publicId);
  },

  /** Never throws. */
  async deleteImages(publicIds: string[]): Promise<void> {
    await (await media()).deleteImages(publicIds);
  },

  /** Store an uploaded article image as site content (resized to fit 1920×1080). Logs and rethrows a failure. */
  async uploadArticleImage(buffer: Buffer): Promise<{ url: string; publicId: string }> {
    try {
      const result = await (await media()).uploadMedia(buffer, 'site-content', {}, { maxWidth: 1920, maxHeight: 1080 });
      return { url: result.url, publicId: result.publicId };
    } catch (err) {
      adminLogger.error('Upload article image error:', err);
      throw err;
    }
  },
};
