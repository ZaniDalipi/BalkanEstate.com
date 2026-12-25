import type Anthropic from '@anthropic-ai/sdk';
import sharp from 'sharp';
import { MAX_INPUT_PIXELS } from '../../../services/media/imageVariants';
import { apiLogger } from '../../../utils/logger';

/**
 * Long edge of the photos sent to Claude. Plenty to recognise a room and its
 * materials, and a photo is billed by its pixels: about 1,000 tokens at this
 * size against up to 4,800 for a full-size one. It also keeps a 30-photo
 * listing well inside the API's request size limit.
 */
const MAX_EDGE = 1024;

const toBlock = async (photo: Buffer): Promise<Anthropic.ImageBlockParam> => {
  const jpeg = await sharp(photo, { limitInputPixels: MAX_INPUT_PIXELS })
    .rotate() // phones store the orientation in EXIF, which the resize would drop
    .resize(MAX_EDGE, MAX_EDGE, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 80 })
    .toBuffer();
  return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg.toString('base64') } };
};

/**
 * The photos as message blocks, each after its 0-based number so the tags refer
 * to the right one. A photo that can't be decoded keeps its number and is
 * described as unreadable, so one bad file doesn't cost the seller the whole
 * analysis; when none can be read there is nothing to analyse and it throws.
 */
export const photoBlocks = async (photos: Buffer[]): Promise<Anthropic.ContentBlockParam[]> => {
  const blocks: Anthropic.ContentBlockParam[] = [];
  let readable = 0;
  // One at a time: decoding 30 photos at once would need a lot of memory.
  for (const [index, photo] of photos.entries()) {
    try {
      const image = await toBlock(photo);
      blocks.push({ type: 'text', text: `Image ${index}:` }, image);
      readable += 1;
    } catch (error) {
      apiLogger.warn(`Listing photo ${index} could not be read: ${error instanceof Error ? error.message : String(error)}`);
      blocks.push({ type: 'text', text: `Image ${index}: this file could not be opened. Tag it 'other' and ignore it otherwise.` });
    }
  }
  if (readable === 0) throw new Error('None of the photos could be read');
  return blocks;
};
