import { convertToUploadableImage } from '@/src/shared/utils/imageConversion';

/** What the file chooser offers. Without HEIC in it, an iPhone hands over a JPEG by itself. */
export const CERTIFICATE_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp,image/gif,image/avif,image/tiff';
export const MAX_CERTIFICATE_MB = 10;

const TYPES: Record<string, string> = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', tif: 'image/tiff', tiff: 'image/tiff',
};

export type CertificateFile = { ok: true; file: File } | { ok: false; reason: 'type' | 'size' | 'empty' };

/** Makes a chosen file ready to send: HEIC photos become JPEG, and a type the device left out is read from the name. */
export async function prepareCertificate(chosen: File): Promise<CertificateFile> {
  if (chosen.size === 0) return { ok: false, reason: 'empty' };
  const file = await convertToUploadableImage(chosen);
  const type = Object.values(TYPES).includes(file.type) ? file.type : file.type ? undefined : TYPES[file.name.split('.').pop()?.toLowerCase() ?? ''];
  if (!type) return { ok: false, reason: 'type' };
  if (file.size > MAX_CERTIFICATE_MB * 1024 * 1024) return { ok: false, reason: 'size' };
  return { ok: true, file: file.type ? file : new File([file], file.name, { type }) };
}

export const readableSize = (bytes: number): string => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
