/**
 * What kind of video a file really is, read from its first bytes rather than
 * its name or the browser's claim, or null when it isn't a video we play.
 *
 *  - MP4 and QuickTime (.mov): an ISO box `ftyp` at byte 4, the brand after it
 *    telling them apart (`qt  ` is QuickTime).
 *  - WebM: the EBML magic 1A 45 DF A3.
 */
export type SniffedVideo = { ext: 'mp4' | 'mov' | 'webm'; contentType: string };

export const sniffVideo = (buffer: Buffer): SniffedVideo | null => {
  if (buffer.length >= 12 && buffer.toString('latin1', 4, 8) === 'ftyp') {
    const brand = buffer.toString('latin1', 8, 12);
    return brand === 'qt  ' ? { ext: 'mov', contentType: 'video/quicktime' } : { ext: 'mp4', contentType: 'video/mp4' };
  }
  if (buffer.length >= 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    return { ext: 'webm', contentType: 'video/webm' };
  }
  return null;
};
