import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { apiLogger } from '../../../../infrastructure/logging/logger';

// Target long-edge (px) for the high-quality downloadable restyle image.
const HQ_LONG_EDGE = 2048;

/**
 * Aspect ratios the Gemini image model is able to output, as width / height.
 * The model re-frames the scene to fill whatever ratio it picks, so an
 * unconstrained request comes back cropped and zoomed in compared with the
 * source photo. We always ask for the ratio closest to the original instead.
 */
const IMAGE_ASPECT_RATIOS: ReadonlyArray<{ label: string; ratio: number }> = [
  { label: '21:9', ratio: 21 / 9 },
  { label: '16:9', ratio: 16 / 9 },
  { label: '3:2', ratio: 3 / 2 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '1:1', ratio: 1 },
  { label: '3:4', ratio: 3 / 4 },
  { label: '2:3', ratio: 2 / 3 },
  { label: '9:16', ratio: 9 / 16 },
];

/**
 * Picks the supported aspect ratio closest to the given image dimensions.
 * Compared on a log scale so "one third wider" counts the same whether the
 * photo is portrait or landscape. Falls back to 4:3 for unusable dimensions.
 */
export const nearestSupportedAspectRatio = (width?: number, height?: number): string => {
  if (!width || !height || width <= 0 || height <= 0) return '4:3';
  const ratio = width / height;
  return IMAGE_ASPECT_RATIOS.reduce((best, candidate) =>
    Math.abs(Math.log(ratio / candidate.ratio)) < Math.abs(Math.log(ratio / best.ratio)) ? candidate : best
  ).label;
};

/**
 * How far the generated image's proportions may drift from the source before we
 * stop nudging them back. Within this margin the correction is an imperceptible
 * stretch that keeps the before/after slider perfectly aligned; beyond it we
 * leave the model's framing alone rather than visibly distorting the photo.
 */
const ASPECT_MATCH_TOLERANCE = 0.08;

// ~8%

/**
 * Output size for a generated restyle: upscaled to the high-quality long edge,
 * and squared up to the source photo's proportions when the model's output only
 * drifted slightly from them. `sourceRatio` of 0 means the source could not be
 * measured, in which case the model's own proportions are kept.
 */
export const restyleOutputSize = (
  width: number,
  height: number,
  sourceRatio = 0
): { width: number; height: number } => {
  if (!width || !height || width <= 0 || height <= 0) return { width, height };

  const outRatio = width / height;
  // Only correct a small drift — a bigger mismatch would need a visible
  // stretch, so the model's own framing is kept instead.
  const targetRatio =
    sourceRatio > 0 && Math.abs(Math.log(outRatio / sourceRatio)) <= ASPECT_MATCH_TOLERANCE
      ? sourceRatio
      : outRatio;

  const longEdge = Math.max(width, height);
  const targetLongEdge = longEdge < HQ_LONG_EDGE ? HQ_LONG_EDGE : longEdge;

  return targetRatio >= 1
    ? { width: targetLongEdge, height: Math.round(targetLongEdge / targetRatio) }
    : { width: Math.round(targetLongEdge * targetRatio), height: targetLongEdge };
};

const DISCLAIMER_TEXT = 'VIRTUALLY STAGED · AI-GENERATED · FOR DEMONSTRATION ONLY — NOT AN ACTUAL PHOTO OF THE PROPERTY';

/**
 * A font bundled with the app so the caption always has glyphs to draw. The text
 * renderer otherwise falls back to whatever fonts the host has installed, which
 * on a minimal deploy container is none — the caption then rasterises as a row
 * of empty "tofu" boxes. We resolve a real font file and hand it to sharp.
 *
 * `__dirname` is `.../src/modules/ai/infrastructure/gemini` under ts-node and the same folder in
 * `dist` once compiled, so `../../../../../assets/fonts` finds the font in the repo layout
 * and `../../../../assets/fonts` finds the copy that `npm run build` places inside `dist`.
 * Between them a deploy works whether it ships the backend folder or `dist`
 * alone; disclaimerCaption.test.ts guards both routes plus the Dockerfiles.
 */
const DISCLAIMER_FONT_CANDIDATES = [
  path.resolve(__dirname, '../../../../../assets/fonts/DejaVuSans-Bold.ttf'),
  path.resolve(__dirname, '../../../../assets/fonts/DejaVuSans-Bold.ttf'),
  // System copies, if the host happens to have DejaVu installed. Alpine (our
  // production base) puts it under ttf-dejavu; Debian/Ubuntu under truetype.
  '/usr/share/fonts/ttf-dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
];

export const resolveDisclaimerFontPath = (): string | undefined =>
  DISCLAIMER_FONT_CANDIDATES.find((candidate) => {
    try { return fs.existsSync(candidate); } catch { return false; }
  });

const DISCLAIMER_FONT_PATH = resolveDisclaimerFontPath();

const escapePangoMarkup = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Composite a disclaimer caption bar onto the bottom of a generated image so the
 * AI staging can never be mistaken for a real listing photo, even once downloaded.
 * Non-fatal: returns the original buffer if compositing fails.
 */
export const addDisclaimerCaption = async (buffer: Buffer): Promise<Buffer> => {
  try {
    const meta = await sharp(buffer).metadata();
    const width = meta.width || 0;
    const height = meta.height || 0;
    if (!width || !height) return buffer;

    if (!DISCLAIMER_FONT_PATH) {
      // Without a real font file the text renderer draws empty "tofu" boxes.
      // Skip the caption rather than baking gibberish into the image — the UI
      // still shows the disclaimer next to the picture.
      apiLogger.error(
        `No caption font found. Looked in: ${DISCLAIMER_FONT_CANDIDATES.join(', ')}. ` +
        'Ship backend/assets/fonts with the build so the disclaimer can be drawn.'
      );
      return buffer;
    }

    const fontSize = Math.max(12, Math.round(height * 0.02));

    // Render the caption with sharp's (Pango) text renderer using an explicit
    // bundled font, so glyphs draw regardless of which fonts the host has.
    let textPng = await sharp({
      text: {
        text: `<span foreground="white">${escapePangoMarkup(DISCLAIMER_TEXT)}</span>`,
        fontfile: DISCLAIMER_FONT_PATH,
        font: `DejaVu Sans Bold ${fontSize}`,
        rgba: true,
        align: 'center',
      },
    }).png().toBuffer();

    let tMeta = await sharp(textPng).metadata();
    let textWidth = tMeta.width || 0;
    let textHeight = tMeta.height || 0;

    // Guarantee the single-line caption fits the image width.
    const maxTextWidth = Math.round(width * 0.96);
    if (textWidth > maxTextWidth && textWidth > 0) {
      textPng = await sharp(textPng).resize({ width: maxTextWidth }).png().toBuffer();
      tMeta = await sharp(textPng).metadata();
      textWidth = tMeta.width || 0;
      textHeight = tMeta.height || 0;
    }

    const verticalPadding = Math.round(textHeight * 0.9);
    const barHeight = Math.max(28, textHeight + verticalPadding);
    const barTop = height - barHeight;
    const textLeft = Math.max(0, Math.round((width - textWidth) / 2));
    const textTop = Math.round(barTop + (barHeight - textHeight) / 2);

    return await sharp(buffer)
      .composite([
        {
          input: {
            create: { width, height: barHeight, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.6 } },
          },
          left: 0,
          top: barTop,
        },
        { input: textPng, left: textLeft, top: textTop },
      ])
      .png({ quality: 100, compressionLevel: 6 })
      .toBuffer();
  } catch (e) {
    apiLogger.warn(`Disclaimer caption failed, returning image without it: ${e instanceof Error ? e.message : String(e)}`);
    return buffer;
  }
};
