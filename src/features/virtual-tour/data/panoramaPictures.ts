/** Fetching panoramas for the viewer, and making oversized ones smaller before upload. */
import { optimizeImageUrl } from '@/config/mediaConfig';
import { MAX_PANORAMA_WIDTH, needsShrinking } from '../domain/panoramaFile';

/** The quick first picture of a room, and the one it is replaced with once that has arrived. */
export const panoramaSources = (url: string): { quick: string; sharp: string } => ({
  quick: optimizeImageUrl(url, { width: 1280 }) || url,
  sharp: url,
});

/**
 * Load a picture for WebGL. It needs the media host's CORS headers, so it is
 * asked for with a query of its own: a copy the browser cached without them
 * (a thumbnail) is never reused.
 */
export const loadPanorama = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The 360° picture could not be loaded'));
    img.src = `${src}${src.includes('?') ? '&' : '?'}pano=1`;
  });

/** The picture as it is uploaded: itself, or a smaller copy when it is larger than is ever shown. */
export async function shrinkPanorama(file: File, width: number): Promise<File> {
  if (!needsShrinking(width, file.size) || typeof createImageBitmap === 'undefined') return file;
  const w = Math.min(width, MAX_PANORAMA_WIDTH);
  const bitmap = await createImageBitmap(file, { resizeWidth: w, resizeHeight: Math.round(w / 2), resizeQuality: 'high' });
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : file;
}
