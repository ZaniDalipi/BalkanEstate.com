import sharp from 'sharp';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { RestyleError, RESTYLE_UNAVAILABLE_MESSAGES, type RestyleFailureReason } from '../domain/restyleError';
import { MAX_INPUT_PIXELS } from '../../media';

/**
 * The room styler on Cloudflare Workers AI (FLUX.2 klein 4B) instead of Gemini.
 * An account gets 10,000 "neurons" a day for free; one picture takes about 110.
 *
 * ROOM_STYLER_PROVIDER=cloudflare switches it on. It needs CLOUDFLARE_AI_TOKEN (an
 * API token with the "Workers AI" permission) and the account id, which is the
 * one R2 already uses.
 */
const DEFAULT_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const TIMEOUT_MS = 60_000;

/** Cloudflare only takes photos below 512x512. */
const MAX_INPUT_EDGE = 511;
/** Up to a megapixel costs the same, so the picture is made that big. */
const OUTPUT_PIXELS = 1024 * 1024;
const SIZE_STEP = 16;

const NO_IMAGE_MESSAGE = 'The AI could not restyle this photo. Please try a different photo or style.';

interface CloudflareAnswer {
  result?: { image?: string };
  errors?: { code?: number; message?: string }[];
}

const accountId = (): string | undefined =>
  process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || process.env.R2_ACCOUNT_ID?.trim() || undefined;

export const usesCloudflareImages = (): boolean =>
  process.env.ROOM_STYLER_PROVIDER?.trim().toLowerCase() === 'cloudflare';

/** Who makes the pictures. */
export const roomStylerProvider = (): 'cloudflare' | 'gemini' => (usesCloudflareImages() ? 'cloudflare' : 'gemini');

export const isCloudflareImagesConfigured = (): boolean => !!accountId() && !!process.env.CLOUDFLARE_AI_TOKEN;

/** About a megapixel in the photo's own proportions, in steps the model can draw. */
export const cloudflareOutputSize = (width: number, height: number): { width: number; height: number } => {
  const scale = Math.sqrt(OUTPUT_PIXELS / (width * height));
  // Rounded down, so it never passes the megapixel; 256-1920 is what the model accepts.
  const edge = (px: number) => Math.min(1920, Math.max(256, Math.floor((px * scale) / SIZE_STEP) * SIZE_STEP));
  return { width: edge(width), height: edge(height) };
};

export interface CloudflareRestyle {
  photo: Buffer;
  styleId: string;
  styleLabel: string;
  stylePrompt: string;
  category: 'interior' | 'exterior';
}

/** Much shorter than Gemini's: FLUX reads only the first few hundred words of a prompt. */
export const cloudflarePrompt = ({ styleId, styleLabel, stylePrompt, category }: Omit<CloudflareRestyle, 'photo'>): string => {
  const keep = category === 'exterior'
    ? 'Keep the same building: same shape, rooflines, number of floors, and every window, door and balcony in its place. Keep the same camera angle, framing and surroundings.'
    : 'Keep the same room: same walls, ceiling, windows and doors in their places, and the same view outside. Keep the same camera angle and framing.';
  const task =
    styleId === 'no-furniture' ? `Edit this photo of a room. ${stylePrompt}`
    : styleId === 'ext-refresh' ? `Edit this photo of a house. ${stylePrompt}`
    : category === 'exterior' ? `Restyle the outside of the house in this photo in ${styleLabel} style. ${stylePrompt}`
    : `Redecorate the room in this photo in ${styleLabel} style. ${stylePrompt}`;
  return `${task} ${keep} Realistic real-estate photograph in natural daylight. No people, text or logos.`;
};

const reasonFor = (status: number): RestyleFailureReason => {
  if (status === 429) return 'quota';
  if (status === 401 || status === 403) return 'auth';
  if (status === 404 || status === 410) return 'model_gone';
  return 'overloaded';
};

const unavailable = (reason: RestyleFailureReason) =>
  new RestyleError('unavailable', RESTYLE_UNAVAILABLE_MESSAGES[reason], reason);

/** One restyled picture, or a RestyleError saying why there is none. */
export const generateCloudflareRestyle = async ({ photo, ...style }: CloudflareRestyle): Promise<Buffer> => {
  const input = await sharp(photo, { limitInputPixels: MAX_INPUT_PIXELS })
    .resize(MAX_INPUT_EDGE, MAX_INPUT_EDGE, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 95 })
    .toBuffer({ resolveWithObject: true });
  const size = cloudflareOutputSize(input.info.width, input.info.height);

  const form = new FormData();
  form.append('prompt', cloudflarePrompt(style));
  form.append('input_image_0', new Blob([new Uint8Array(input.data)], { type: 'image/jpeg' }), 'photo.jpg');
  form.append('width', String(size.width));
  form.append('height', String(size.height));

  const model = process.env.CLOUDFLARE_IMAGE_MODEL || DEFAULT_MODEL;
  let response: Response;
  let body: CloudflareAnswer | null;
  try {
    response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId()}/ai/run/${model}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_AI_TOKEN}` },
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = (await response.json().catch(() => null)) as CloudflareAnswer | null;
  } catch (error) {
    apiLogger.error(`Cloudflare restyle got no answer: ${error instanceof Error ? error.message : String(error)}`);
    throw unavailable('overloaded');
  }

  if (!response.ok) {
    const details = body?.errors?.map(({ code, message }) => `${code ?? ''} ${message ?? ''}`.trim()).join('; ');
    apiLogger.error(`Cloudflare restyle with ${model} failed: status=${response.status} ${details ?? ''}`);
    if (response.status === 400) throw new RestyleError('no_image', NO_IMAGE_MESSAGE);
    throw unavailable(reasonFor(response.status));
  }
  if (!body?.result?.image) throw new RestyleError('no_image', NO_IMAGE_MESSAGE);
  // Debug lines are printed in development only.
  apiLogger.debug(`🎨 Reimagine: used CLOUDFLARE (${model})`);
  return Buffer.from(body.result.image, 'base64');
};
