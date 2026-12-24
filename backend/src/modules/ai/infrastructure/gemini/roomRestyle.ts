import sharp from 'sharp';
import { apiLogger } from '../../../../infrastructure/logging/logger';
import { isModelGone } from '../../../../infrastructure/ai/geminiModels';
import { getAI, retryWithBackoff } from './geminiClient';
import { addDisclaimerCaption, nearestSupportedAspectRatio, restyleOutputSize } from './restyleImage';

export interface RoomStyleResult {
  imageBase64: string;
  mimeType: string;
}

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
