/**
 * Try the room styler on photos from your disk, without the site or the database.
 *
 *   npm run try:room-styler -- <style> <photo> [more photos]
 *
 * It uses the provider set in the environment (ROOM_STYLER_PROVIDER, see
 * services/roomStyler/cloudflareImages.ts) and saves each result next to its photo.
 */
import '../config/loadEnv';
import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { restyleRoomImage } from '../modules/ai/infrastructure/geminiService';
import { roomStylerProvider } from '../modules/ai/infrastructure/cloudflareImages';
import { getRoomStyle, ROOM_STYLES, EXTERIOR_STYLES } from '../modules/ai/domain/roomStyles';

const main = async (): Promise<void> => {
  const [styleId = '', ...photos] = process.argv.slice(2);
  const style = getRoomStyle(styleId);
  if (!style || photos.length === 0) {
    console.error(`Usage: npm run try:room-styler -- <style> <photo> [more photos]\nStyles: ${[...ROOM_STYLES, ...EXTERIOR_STYLES].map((s) => s.id).join(', ')}`);
    process.exitCode = 1;
    return;
  }
  const provider = roomStylerProvider();

  for (const photo of photos) {
    // The same size the site sends.
    const source = await sharp(photo).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
    const started = Date.now();
    try {
      const result = await restyleRoomImage(source.toString('base64'), 'image/jpeg', style.id, style.label, style.prompt, style.category ?? 'interior');
      const { dir, name } = path.parse(photo);
      const output = path.join(dir, `${name}.${style.id}.${provider}.png`);
      await fs.writeFile(output, Buffer.from(result.imageBase64, 'base64'));
      console.log(`${output} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
    } catch (error) {
      console.error(`${photo}: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    }
  }
};

void main();
