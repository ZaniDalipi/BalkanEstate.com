/** The images a business may upload as its logo or banner: JPEG, PNG or WebP, at most 5 MB. */
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export type ImageFileCheck = { ok: true } | { ok: false; reason: 'type' | 'size' };

export function checkImageFile(file: Pick<File, 'type' | 'size'>): ImageFileCheck {
  if (!ACCEPTED.includes(file.type)) return { ok: false, reason: 'type' };
  if (file.size > MAX_BYTES) return { ok: false, reason: 'size' };
  return { ok: true };
}
