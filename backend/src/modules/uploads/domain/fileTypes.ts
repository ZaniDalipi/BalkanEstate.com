/** The kinds of file an upload can really be. SVG and HTML are not among them: both can carry script. */
export type FileType = 'jpeg' | 'png' | 'gif' | 'webp' | 'avif' | 'tiff' | 'pdf';

const startsWith = (file: Buffer, bytes: readonly number[]): boolean =>
  file.length >= bytes.length && bytes.every((byte, i) => file[i] === byte);
const ascii = (file: Buffer, from: number, to: number): string => file.toString('latin1', from, to);

/** What a file is, read from its first bytes; its name and the browser's word for it prove nothing. */
export const fileTypeOf = (file: Buffer): FileType | null => {
  if (startsWith(file, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (startsWith(file, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (/^GIF8[79]a$/.test(ascii(file, 0, 6))) return 'gif';
  if (ascii(file, 0, 4) === 'RIFF' && ascii(file, 8, 12) === 'WEBP') return 'webp';
  if (ascii(file, 4, 8) === 'ftyp' && /^avi[fs]$/.test(ascii(file, 8, 12))) return 'avif';
  if (ascii(file, 0, 5) === '%PDF-') return 'pdf';
  if (startsWith(file, [0x49, 0x49, 0x2a, 0x00]) || startsWith(file, [0x4d, 0x4d, 0x00, 0x2a])) return 'tiff';
  return null;
};
