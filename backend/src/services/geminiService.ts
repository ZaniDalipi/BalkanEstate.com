import { GoogleGenAI } from '@google/genai';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { apiLogger } from '../utils/logger';
import { isModelGone } from './geminiModels';

// Target long-edge (px) for the high-quality downloadable restyle image.
const HQ_LONG_EDGE = 2048;

let ai: GoogleGenAI | null = null;

const getAI = (): GoogleGenAI => {
  if (!ai) {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_AI_API_KEY is not configured');
    }
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'Referer': process.env.FRONTEND_URL || 'https://balkanestateai.com',
        },
      },
    });
  }
  return ai;
};

// ============================================================================
// Types
// ============================================================================

export interface RoomStyleResult {
  imageBase64: string;
  mimeType: string;
}

// Retry configuration for handling 503 and other transient errors
const MAX_RETRIES = 5;
const INITIAL_DELAY = 2000; // 2 seconds

/**
 * Retry wrapper for Gemini API calls with exponential backoff
 * Handles 503 errors and other transient failures
 */
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = MAX_RETRIES,
  delay = INITIAL_DELAY
): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    // Never retry auth/config errors — they won't resolve on retry
    const isNonRetryable =
      error?.status === 400 ||
      error?.status === 401 ||
      error?.status === 403 ||
      error?.message?.includes('API key') ||
      error?.message?.includes('API_KEY_INVALID') ||
      error?.message?.includes('PERMISSION_DENIED') ||
      error?.message?.includes('not found for API version');

    if (isNonRetryable) {
      throw error;
    }

    // Check if error is retryable (503, network errors, rate limits)
    const isRetryable =
      error?.status === 503 ||
      error?.status === 429 ||
      error?.code === 'ECONNRESET' ||
      error?.code === 'ETIMEDOUT' ||
      error?.message?.includes('503') ||
      error?.message?.includes('Service Unavailable') ||
      error?.message?.includes('timeout') ||
      error?.message?.includes('ECONNRESET') ||
      error?.message?.includes('ETIMEDOUT');

    if (!isRetryable || retries <= 0) {
      throw error;
    }

    apiLogger.warn(`Gemini API call failed, retrying in ${delay}ms... (${MAX_RETRIES - retries + 1}/${MAX_RETRIES})`);
    apiLogger.warn(`Error: ${error?.message || String(error)}`);
    await new Promise(resolve => setTimeout(resolve, delay));

    // Exponential backoff: double the delay for next retry
    return retryWithBackoff(fn, retries - 1, delay * 2);
  }
}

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
const ASPECT_MATCH_TOLERANCE = 0.08; // ~8%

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
 * `__dirname` is `.../src/services` under ts-node and `.../dist/services` once
 * compiled, so `../../assets/fonts` finds the font in the repo layout and
 * `../assets/fonts` finds the copy that `npm run build` places inside `dist`.
 * Between them a deploy works whether it ships the backend folder or `dist`
 * alone; disclaimerCaption.test.ts guards both routes plus the Dockerfiles.
 */
const DISCLAIMER_FONT_CANDIDATES = [
  path.resolve(__dirname, '../../assets/fonts/DejaVuSans-Bold.ttf'),
  path.resolve(__dirname, '../assets/fonts/DejaVuSans-Bold.ttf'),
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

/**
 * Why a restyle failed, so the controller can answer with the right status:
 * `no_image` — the model answered but gave no picture (the photo didn't suit the
 * style, or a safety block); `unavailable` — no image model could be reached.
 */
export type RestyleFailureReason = 'quota' | 'auth' | 'model_gone' | 'overloaded';

export class RestyleError extends Error {
  constructor(
    public readonly kind: 'no_image' | 'unavailable',
    message: string,
    public readonly reason?: RestyleFailureReason
  ) {
    super(message);
    this.name = 'RestyleError';
  }
}

/**
 * Image models to try, in order. Google retires image models on short notice;
 * when one is gone (404 / "not found" / "not supported") the next is tried, so a
 * retirement doesn't take the room styler down. GEMINI_IMAGE_MODEL puts a model
 * of your choice first without a deploy of code.
 */
const RESTYLE_IMAGE_MODELS = [
  process.env.GEMINI_IMAGE_MODEL,
  'gemini-2.5-flash-image',
  'gemini-3.1-flash-image-preview',
  'gemini-3-pro-image-preview',
].filter((m, i, all): m is string => !!m && all.indexOf(m) === i);

const errorText = (e: any): string =>
  `${e?.status ?? ''} ${e?.message ?? String(e)}`.toLowerCase();

const isAspectRatioRejected = (e: any): boolean => {
  const text = errorText(e);
  return text.includes('aspect') || text.includes('imageconfig') || text.includes('image_config');
};

const RESTYLE_UNAVAILABLE_MESSAGES: Record<RestyleFailureReason, string> = {
  quota: 'The AI image quota is used up (the Gemini API key has no image-generation quota or billing left). Please try again later.',
  auth: 'The AI image service refused our API key. Please try again later.',
  model_gone: 'The AI image model is no longer available. Please try again later.',
  overloaded: 'The AI image service is busy right now. Please try again in a minute.',
};

/** Sort a Gemini error into a reason we can show; undefined when it's none of them. */
export const restyleFailureReason = (e: unknown): RestyleFailureReason | undefined => {
  const text = errorText(e);
  if ((e as any)?.status === 429 || text.includes('429') || text.includes('quota') || text.includes('resource_exhausted')) return 'quota';
  if ((e as any)?.status === 401 || (e as any)?.status === 403 || text.includes('api key') || text.includes('permission')) return 'auth';
  if (isModelGone(e)) return 'model_gone';
  if (text.includes('503') || text.includes('overloaded') || text.includes('unavailable')) return 'overloaded';
  return undefined;
};

/**
 * Ask the image models in turn until one answers. A model that rejects the
 * aspect-ratio option is asked once more without it.
 */
const generateRestyleImage = async (
  prompt: string,
  imageBase64: string,
  mimeType: string,
  aspectRatio: string | undefined
) => {
  let lastError: unknown;
  for (const model of RESTYLE_IMAGE_MODELS) {
    const call = (ratio: string | undefined) =>
      retryWithBackoff(() =>
        getAI().models.generateContent({
          model,
          contents: { parts: [{ text: prompt }, { inlineData: { data: imageBase64, mimeType } }] },
          ...(ratio ? { config: { imageConfig: { aspectRatio: ratio } } } : {}),
        })
      );
    try {
      try {
        return await call(aspectRatio);
      } catch (e) {
        if (!aspectRatio || !isAspectRatioRejected(e) || isModelGone(e)) throw e;
        apiLogger.warn(`Image model ${model} rejected aspectRatio ${aspectRatio}; retrying without it`);
        return await call(undefined);
      }
    } catch (e: any) {
      lastError = e;
      apiLogger.error(`Room restyle with ${model} failed: status=${e?.status ?? '-'} ${e?.message ?? String(e)}`);
      if (!isModelGone(e)) break;
    }
  }
  const reason = restyleFailureReason(lastError);
  if (reason) throw new RestyleError('unavailable', RESTYLE_UNAVAILABLE_MESSAGES[reason], reason);
  throw lastError;
};

/**
 * Restyle (or empty) a room photo in a chosen interior design style.
 * Uses Gemini's image model ("Nano Banana") to re-render the SAME space while
 * preserving the architecture, camera angle and proportions. A disclaimer caption
 * is baked onto the result. Returns the generated image as base64 + its mime type.
 */
export const restyleRoomImage = async (
  imageBase64: string,
  mimeType: string,
  styleId: string,
  styleLabel: string,
  stylePrompt: string,
  category: 'interior' | 'exterior' = 'interior'
): Promise<RoomStyleResult> => {
  const isEmptyRoom = styleId === 'no-furniture';
  const isExterior = category === 'exterior';
  const isExtRefresh = styleId === 'ext-refresh';

  const subjectPreservation = `SUBJECT PRESERVATION (critical):
- Keep the EXACT same space as the input photo: for interiors keep wall positions, window and door locations and sizes, ceiling height, floor plan and proportions; for exteriors keep the building's footprint, rooflines, window/door positions and number of floors. The structural shell must be unchanged.
- Built-in fixtures (bathtub, shower, sink, toilet, tiles, kitchen cabinets/counters, etc.) are NOT part of the structure: keep them in their existing POSITIONS with realistic plumbing, but their style, material and finish SHOULD change to match the chosen style.
- Keep the SAME camera angle, perspective and framing as the original photo.
- NEVER invent or hallucinate a different room, building, or scene, and never change the type of space.
- Preserve any real view visible through the windows and the real surroundings.
- Do NOT add people, pets, on-image text, logos, watermarks, or captions.`;

  const framing = `FRAMING — KEEP IT IDENTICAL (critical):
- Return the SAME view at the SAME zoom level. Do NOT zoom in or out, do not crop, pan, tilt, or move the camera closer to or further from the subject.
- Every object visible in the input photo must still be visible in the output, at the same size and in the same place, right up to the edges of the frame.
- Keep the input's aspect ratio and edges: nothing may be cut off at the top, bottom, left or right, and no new area may be invented beyond the original edges.
- Treat this as editing the pixels of the given photograph in place, not as re-shooting the scene.`;

  let task: string;
  if (isEmptyRoom) {
    task = `TASK — EMPTY THE ROOM:
- Remove ALL furniture, rugs, decor, wall art, plants, curtains and clutter so the room is completely empty and unfurnished.
- Keep the existing wall color/finish and flooring exactly as they are — do NOT repaint or re-floor.
- Result: a clean, bright, empty real-estate photograph of the same space.`;
  } else if (isExtRefresh) {
    task = `TASK — REFRESH & LANDSCAPING (exterior):
- Keep the same house exactly as it is. Only tidy and refresh the outdoors: healthy green lawn and plants, trimmed hedges, clean driveway and paths, and remove clutter, cars, bins and debris. Clean the facade.
- Do NOT restyle or change the architecture, materials or colours of the building.`;
  } else if (isExterior) {
    task = `TASK — RESTYLE THE EXTERIOR of the house in the "${styleLabel}" architectural style:
STYLE BRIEF — ${styleLabel}: ${stylePrompt}
- Restyle the facade cladding/paint, roof material and colour, front door, window frames and trim, garage, driveway/path and landscaping so the house convincingly matches the "${styleLabel}" style.
- Keep the building's structure, footprint, rooflines, window and door positions and number of floors unchanged — never add or remove floors or change the building's shape.`;
  } else {
    task = `TASK — RESTYLE THE INTERIOR in the "${styleLabel}" style:
STYLE BRIEF — ${styleLabel}: ${stylePrompt}
- Restyle EVERY interior element to match the style: furniture, decor, textiles, rugs, wall treatment/paint, flooring finish, lighting fixtures and the overall color palette.
- Also restyle the built-in fixtures and fittings that are present in the room:
  · Bathroom: the bathtub, shower, vanity, sink/basin, faucets and taps, toilet, wall & floor tiles, mirror, towel rails, radiators and all hardware.
  · Kitchen: the cabinetry, countertops, backsplash, sink, faucet and visible appliances.
- Update each fixture's design, material and finish to suit the "${styleLabel}" style, and update or neatly conceal any exposed pipes/plumbing to match. Keep every fixture in its EXISTING position and keep the plumbing layout realistic.
- Do NOT leave any element in the original style — the whole room should convincingly read as "${styleLabel}".`;
  }

  const prompt = `You are an expert interior designer and architectural photographer. Edit the provided real-estate photograph exactly as instructed.

${subjectPreservation}

${framing}

${task}

PHOTOREALISM (this is critical — the result must look like a REAL photo, not AI):
- Render it as a genuine real-estate listing PHOTOGRAPH, as if shot with a full-frame DSLR camera and a ~24mm wide-angle lens.
- Use natural daylight; match the original photo's lighting direction, warmth and time of day.
- Include realistic, physically-accurate soft shadows and contact shadows, accurate reflections, and true-to-life material textures (wood grain, fabric weave, matte and gloss surfaces).
- Keep natural color balance and realistic dynamic range; avoid over-saturation and over-sharpening.
- Preserve subtle real-world imperfections and fine surface detail. Add a very slight, natural photographic grain.
- It MUST NOT look like a 3D render, CGI, a video-game screenshot, an illustration, or digital art. Avoid the over-smooth, waxy, plastic, "too perfect" AI look.

Output only the edited photograph.`;

  // Measure the source photo so we can ask for the same proportions back. Left
  // unconstrained, the model reframes the scene into a ratio of its own choosing,
  // which comes back looking zoomed in on the original.
  let sourceRatio = 0;
  let aspectRatio: string | undefined;
  try {
    const sourceMeta = await sharp(Buffer.from(imageBase64, 'base64')).metadata();
    if (sourceMeta.width && sourceMeta.height) {
      sourceRatio = sourceMeta.width / sourceMeta.height;
      aspectRatio = nearestSupportedAspectRatio(sourceMeta.width, sourceMeta.height);
    }
  } catch (e) {
    // Unreadable source: let the model choose rather than forcing a ratio that
    // could itself reframe the photo.
    apiLogger.warn(`Could not read source image dimensions, letting the model pick the aspect ratio: ${e instanceof Error ? e.message : String(e)}`);
  }

  const result = await generateRestyleImage(prompt, imageBase64, mimeType || 'image/jpeg', aspectRatio);

  const candidate = result.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];
  const imagePart = parts.find((p: any) => p.inlineData?.data);

  if (!imagePart?.inlineData?.data) {
    // No image returned — a safety block, or a text-only answer (often when the
    // photo doesn't fit the task, e.g. "empty the room" on a building exterior).
    const textPart = parts.find((p: any) => typeof p.text === 'string')?.text;
    apiLogger.warn(
      `Room restyle returned no image. finishReason=${candidate?.finishReason ?? '(none)'} ` +
      `blockReason=${(result as any).promptFeedback?.blockReason ?? '(none)'} text=${textPart || '(none)'}`
    );
    throw new RestyleError(
      'no_image',
      isExterior || styleId.startsWith('ext-')
        ? 'The AI could not restyle this photo. Please try a different photo or style.'
        : 'The AI could not restyle this photo. If it shows a building from outside, switch to the Exterior tab, or try a different photo.'
    );
  }

  const rawBuffer = Buffer.from(imagePart.inlineData.data, 'base64');

  // Upscale to a high-quality version for download. The generative model outputs
  // ~1024px on the long edge; enlarge with a high-quality kernel + gentle sharpen
  // so the saved file is crisp for viewing/printing. The same resize also snaps
  // the proportions back to the source photo's when the model came back a hair
  // off the requested ratio, so the before/after slider lines up exactly and the
  // restyled room reads as the same shot rather than a cropped-in one. Falls back
  // to the raw image if sharp fails for any reason. A disclaimer caption is baked
  // on either way.
  let finalBuffer: Buffer = rawBuffer;
  try {
    const meta = await sharp(rawBuffer).metadata();
    const width = meta.width || 0;
    const height = meta.height || 0;
    let pipeline = sharp(rawBuffer);

    if (width > 0 && height > 0) {
      const target = restyleOutputSize(width, height, sourceRatio);
      if (target.width !== width || target.height !== height) {
        pipeline = pipeline.resize({
          width: target.width,
          height: target.height,
          kernel: 'lanczos3',
          fit: 'fill',
        });
        if (Math.max(target.width, target.height) > Math.max(width, height)) {
          pipeline = pipeline.sharpen();
        }
      }
    }

    finalBuffer = await pipeline.png({ quality: 100, compressionLevel: 6 }).toBuffer();
  } catch (e) {
    apiLogger.warn(`HQ upscale failed, using raw model image: ${e instanceof Error ? e.message : String(e)}`);
  }

  finalBuffer = await addDisclaimerCaption(finalBuffer);
  return { imageBase64: finalBuffer.toString('base64'), mimeType: 'image/png' };
};
