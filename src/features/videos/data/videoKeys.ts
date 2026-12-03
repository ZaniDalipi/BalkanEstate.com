/** Video query keys (shape unchanged from the inline key in useVideoPreview). */
import type { VideoFormat } from '../domain/video';

export const videoKeys = {
  preview: (propertyId: string, format?: VideoFormat, duration?: number) =>
    ['videoPreview', propertyId, format, duration] as const,
};
