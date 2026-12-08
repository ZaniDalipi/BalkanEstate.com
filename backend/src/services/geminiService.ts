import { GoogleGenAI, Type } from '@google/genai';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { apiLogger } from '../utils/logger';
import { AI_SEARCH_QUERY_SCHEMA, AI_SEARCH_RULES, sanitizeAiSearchQuery } from './aiSearchQuery';
import { PROPERTY_IMAGE_TAGS, type PropertyImageTag } from '../config/propertyImageTags';
import { getGeminiApiKey } from '../config/geminiKey';

// Target long-edge (px) for the high-quality downloadable restyle image.
const HQ_LONG_EDGE = 2048;

let ai: GoogleGenAI | null = null;

const getAI = (): GoogleGenAI => {
  if (!ai) {
    const apiKey = getGeminiApiKey();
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

export interface ImageTag {
  index: number;
  tag: PropertyImageTag;
}

export interface PropertyAnalysisResult {
  bedrooms: number;
  bathrooms: number;
  living_rooms: number;
  sq_meters: number;
  year_built: number;
  parking_spots: number;
  amenities: string[];
  key_features: string[];
  materials: string[];
  description: string;
  image_tags: ImageTag[];
  property_type: 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'other';
  floor_number?: number;
  total_floors?: number;
}

export interface LocationContext {
  country?: string;
  city?: string;
  address?: string;
}

export interface DistanceCalculationResult {
  distanceToCenter: number;
  distanceToSea: number;
  distanceToSchool: number;
  distanceToHospital: number;
}

export interface AiChatResponse {
  responseMessage: string;
  searchQuery: Record<string, any> | null;
  isFinalQuery: boolean;
}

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
 * Get neighborhood insights for a given location
 * Uses Google's Gemini AI to generate contextual information about the area
 */
export const getNeighborhoodInsights = async (
  lat: number,
  lng: number,
  address: string,
  city: string,
  country: string,
  language: string = 'English'
): Promise<string> => {
  const prompt = `
You are a helpful local guide for the "Balkan Estate" real estate agency.
A user is looking at a property located at ${address}, ${city}, ${country} (coordinates: ${lat}, ${lng}).

**IMPORTANT: Your entire response MUST be written in ${language}. Do not use English unless ${language} is English.**

Based on these coordinates, generate a proximity-based summary of the neighborhood. Your response should be helpful for someone considering moving there. Structure your response as a short introductory paragraph followed by a bulleted list.

**Crucially, identify specific, named points of interest and describe how close they are.** Focus on:
- **Schools:** Name specific schools (e.g., "Ivan Gundulić Elementary School").
- **Parks:** Name specific parks (e.g., "Kalemegdan Park").
- **Public Transport:** Name specific train, tram, or bus stations.
- **Other Amenities:** Mention key markets, cafes, or cultural sites by name if they are significant landmarks.

Use phrases like "a short walk to...", "just 5 minutes from...", "conveniently close to..." (translated appropriately to ${language}). Keep the tone friendly and informative. Do not mention the specific coordinates in your response. The response should be in markdown format.

Remember: Write the ENTIRE response in ${language}.
`;

  try {
    const result = await retryWithBackoff(() =>
      getAI().models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      })
    );

    if (!result.text) {
      throw new Error("No text returned from Gemini API");
    }

    return result.text.trim();
  } catch (e) {
    apiLogger.error("Error fetching neighborhood insights:", e instanceof Error ? e.message : String(e));
    throw Object.assign(new Error("Could not retrieve neighborhood insights at this time. Please try again later."), { cause: e });
  }
};

/**
 * Generate property description and analysis from uploaded images
 * Uses Gemini vision capabilities to analyze property photos
 */
export const generateDescriptionFromImages = async (
  images: Buffer[],
  mimeTypes: string[],
  language: string,
  propertyType: 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'land' | 'other',
  location?: LocationContext
): Promise<PropertyAnalysisResult> => {
  // Convert buffers to base64 inline data parts for Gemini API
  const imageParts = images.map((buffer, i) => ({
    inlineData: {
      data: buffer.toString('base64'),
      mimeType: mimeTypes[i] || 'image/jpeg',
    },
  }));

  // Build location context string if provided
  const locationInfo = location && (location.country || location.city || location.address)
    ? `
    **LOCATION CONTEXT:**
    ${location.country ? `- Country: ${location.country}` : ''}
    ${location.city ? `- City: ${location.city}` : ''}
    ${location.address ? `- Address/Neighborhood: ${location.address}` : ''}

    Use this location information to make the description more specific and relevant. Mention local landmarks, nearby attractions, or neighborhood characteristics that would be typical for this area. The description should reflect the character of ${location.city || location.country || 'the area'}.
    `
    : 'The property is located somewhere in the Balkans.';

  const prompt = `You are a professional real estate analyst specializing in Balkan properties. Analyze the following images for a property that is a(n) "${propertyType}". Based on the images and knowing its type, provide a detailed, accurate analysis.

    ${locationInfo}

    The description should be written in ${language} and be tailored specifically for a(n) "${propertyType}". Provide the following details in a JSON object:

    Always make sure to organize the text in a bullet list format where applicable for clarity.

    1.  **description**: A compelling and detailed property description in ${language}, starting with a short intro paragraph and then a bulleted list of "Key Features" and "Materials & Construction". Make sure the tone and focus of the description are appropriate for a(n) "${propertyType}". The description should highlight what makes this property unique and desirable.

    2.  **bedrooms**: Count the number of bedrooms visible in the images. Look for rooms with beds, closets, or typical bedroom furniture. Be precise.

    3.  **bathrooms**: Count the number of bathrooms visible. Look for rooms with toilets, sinks, showers, or bathtubs. Include both full bathrooms and half-baths.

    4.  **living_rooms**: Count the number of living rooms or common areas visible. Look for rooms with sofas, TVs, or social seating arrangements.

    5.  **sq_meters**: Provide a realistic estimation of the total square meters based on room sizes, layout, and property type. For apartments, typical range is 40-150m². For houses, 80-300m². For villas, 150-500m².

    6.  **year_built**: Estimate the construction year based on architectural style, materials, fixtures, and overall condition. Consider: modern (2010+), contemporary (2000-2010), established (1980-2000), older (pre-1980).

    7.  **parking_spots**: Count visible parking spaces including garages, driveways, or designated parking areas. If none are visible, use 0.

    8.  **amenities**: List observable amenities such as "swimming pool", "balcony", "garden", "terrace", "fireplace", "walk-in closet", "laundry room", "basement", "attic". Only include amenities clearly visible in the images.

    9.  **key_features**: List distinctive selling points like "modern kitchen with granite countertops", "hardwood floors throughout", "panoramic city view", "high ceilings", "open floor plan", "renovated bathroom", "built-in wardrobes". Be specific and descriptive.

    10. **materials**: Identify prominent building and finishing materials visible in the images (e.g., "brick exterior", "marble floors", "wood beams", "stainless steel appliances", "ceramic tiles", "stone facade", "parquet flooring").

    11. **image_tags**: CAREFULLY analyze each image and assign the MOST APPROPRIATE tag. Guidelines:
        - 'exterior': Outside views of the building, facade, entrance, or yard
        - 'living_room': Main living areas with sofas, TV, or social seating
        - 'kitchen': Kitchen areas with appliances or counters
        - 'dining_room': A room or area centred on a dining table
        - 'bedroom': Bedrooms with a bed or sleeping area
        - 'kids_room': Children's bedrooms or playrooms (toys, bunk/small beds)
        - 'bathroom': Rooms with a shower or bathtub
        - 'wc': Separate toilets with only a toilet and small sink (no shower/bath)
        - 'hallway': Corridors, entrance halls, or stairways inside the home
        - 'office': Studies or home offices with a desk
        - 'laundry': Laundry rooms with washer/dryer
        - 'storage': Storage rooms, pantries, or walk-in closets
        - 'balcony': Balconies or loggias
        - 'terrace': Terraces, patios, or roof terraces
        - 'garden': Gardens, lawns, or landscaped yards
        - 'pool': Swimming pools
        - 'garage': Garages or covered parking spaces
        - 'basement': Basements or cellars
        - 'attic': Attics or loft spaces under the roof
        - 'view': Photos whose main subject is the view from the property
        - 'other': Anything that fits none of the above or is unclear

        The output must be an array where EVERY image gets a tag. Array length must equal number of images. Each object has 'index' (0-based) and 'tag'.

    12. **property_type**: Confirm the property type. It must be "${propertyType}".

    13. **floor_number**: If the property is an 'apartment', estimate which floor it's on (1-20). Look for views, elevator buttons, or stairwell clues. If not an apartment or unclear, omit this field.

    14. **total_floors**: If the property is a 'house' or 'villa', count the number of floors visible (typically 1-4). If not a house/villa or unclear, omit this field.



    IMPORTANT: Ensure image_tags array has exactly ${images.length} entries, one for each image provided. Be accurate and thorough in your analysis.

    Please provide only the JSON object as a response.
    `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      description: { type: Type.STRING, description: 'A compelling and detailed property description with an intro and bulleted lists for "Key Features" and "Materials & Construction".' },
      bedrooms: { type: Type.INTEGER, description: 'The number of bedrooms visible.' },
      bathrooms: { type: Type.INTEGER, description: 'The number of bathrooms visible.' },
      living_rooms: { type: Type.INTEGER, description: 'The number of living rooms visible.' },
      sq_meters: { type: Type.NUMBER, description: 'An estimation of the total square meters.' },
      year_built: { type: Type.INTEGER, description: 'An estimation of the year the property was built.' },
      parking_spots: { type: Type.INTEGER, description: 'The number of parking spots available.' },
      amenities: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of amenities observed.',
      },
      key_features: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of key selling points.',
      },
      materials: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of prominent building materials seen.',
      },
      image_tags: {
        type: Type.ARRAY,
        description: 'Tags for each image provided.',
        items: {
          type: Type.OBJECT,
          properties: {
            index: { type: Type.INTEGER },
            tag: {
              type: Type.STRING,
              enum: [...PROPERTY_IMAGE_TAGS],
            },
          },
          required: ['index', 'tag'],
        },
      },
      property_type: {
        type: Type.STRING,
        enum: [propertyType],
        description: `The type of the property, which must be '${propertyType}'.`,
      },
      floor_number: {
        type: Type.INTEGER,
        description: 'The floor the apartment is on. Only for apartments.',
        nullable: true,
      },
      total_floors: {
        type: Type.INTEGER,
        description: 'The total number of floors. Only for houses or villas.',
        nullable: true,
      },
    },
    required: ['description', 'bedrooms', 'bathrooms', 'living_rooms', 'sq_meters', 'year_built', 'parking_spots', 'amenities', 'key_features', 'materials', 'image_tags', 'property_type'],
  };

  const result = await retryWithBackoff(() =>
    getAI().models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [{ text: prompt }, ...imageParts] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      },
    })
  );

  if (!result.text) {
    throw new Error("No text returned from Gemini API");
  }

  try {
    const jsonText = result.text.trim();
    const sanitizedJsonText = jsonText.replace(/^```json\n/, '').replace(/\n```$/, '');
    const parsedResult = JSON.parse(sanitizedJsonText);
    return parsedResult as PropertyAnalysisResult;
  } catch (_e) {
    throw new Error("Failed to get a valid response from the AI. Please try again.");
  }
};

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

const isModelGone = (e: any): boolean => {
  const text = errorText(e);
  return e?.status === 404 || text.includes('not found') || text.includes('not supported') ||
    text.includes('deprecated') || text.includes('no longer available');
};

const isAspectRatioRejected = (e: any): boolean => {
  const text = errorText(e);
  return text.includes('aspect') || text.includes('imageconfig') || text.includes('image_config');
};

export const GEMINI_UNAVAILABLE_MESSAGES: Record<RestyleFailureReason, string> = {
  quota: 'The AI quota is used up (the Gemini API key has no quota or billing left for this). Please try again later.',
  auth: 'The AI service refused our API key. Please try again later.',
  model_gone: 'The AI model is no longer available. Please try again later.',
  overloaded: 'The AI service is busy right now. Please try again in a minute.',
};

/** Sort a Gemini error into a reason we can show; undefined when it's none of them. */
export const geminiFailureReason = (e: unknown): RestyleFailureReason | undefined => {
  // A wrapped error keeps Google's own error as its cause: judge by that.
  const cause = (e as any)?.cause;
  if (cause && cause !== e) {
    const fromCause = geminiFailureReason(cause);
    if (fromCause) return fromCause;
  }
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
  const reason = geminiFailureReason(lastError);
  if (reason) throw new RestyleError('unavailable', GEMINI_UNAVAILABLE_MESSAGES[reason], reason);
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

/**
 * Calculate estimated distances from a property to key amenities
 * Uses Gemini AI to estimate distances based on geographic knowledge
 */
export const calculatePropertyDistances = async (
  address: string,
  city: string,
  country: string,
  lat: number,
  lng: number
): Promise<DistanceCalculationResult> => {
  const prompt = `You are a geographic analyst specializing in property locations. Analyze the following property location and provide estimated distances to key amenities:

Property Address: ${address}
City: ${city}
Country: ${country}
Coordinates: ${lat}, ${lng}

Based on your knowledge of ${city}, ${country} and typical urban planning in the region, provide realistic distance estimates (in kilometers) to the following locations:

1. **distanceToCenter**: Distance to the city center/downtown area (main commercial/cultural hub)
2. **distanceToSea**: Distance to the nearest sea, beach, or major waterfront (if landlocked or very far, use 999 km as indicator)
3. **distanceToSchool**: Distance to the nearest primary or secondary school
4. **distanceToHospital**: Distance to the nearest hospital or major medical facility

Provide accurate estimates based on:
- The property's coordinates and address
- Typical infrastructure and amenities in ${city}
- Regional geography and city layout
- For sea distance: consider if the country/city is coastal or landlocked

Return ONLY a JSON object with the four distance values as numbers (in kilometers, rounded to 1 decimal place).
If a location type doesn't apply (e.g., sea for landlocked cities), use 999 to indicate "not applicable/very far".`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      distanceToCenter: {
        type: Type.NUMBER,
        description: 'Distance in km to city center/downtown',
      },
      distanceToSea: {
        type: Type.NUMBER,
        description: 'Distance in km to nearest sea/beach (999 if landlocked)',
      },
      distanceToSchool: {
        type: Type.NUMBER,
        description: 'Distance in km to nearest school',
      },
      distanceToHospital: {
        type: Type.NUMBER,
        description: 'Distance in km to nearest hospital',
      },
    },
    required: ['distanceToCenter', 'distanceToSea', 'distanceToSchool', 'distanceToHospital'],
  };

  const result = await retryWithBackoff(() =>
    getAI().models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [{ text: prompt }] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      },
    })
  );

  if (!result.text) {
    throw new Error("No text returned from Gemini API");
  }

  try {
    const jsonText = result.text.trim();
    const sanitizedJsonText = jsonText.replace(/^```json\n/, '').replace(/\n```$/, '');
    const parsedResult = JSON.parse(sanitizedJsonText);
    return parsedResult as DistanceCalculationResult;
  } catch (_e) {
    throw new Error("Failed to calculate distances. Using default values.");
  }
};

/**
 * Get AI chat response for the real estate assistant
 * Processes conversation history and available properties to provide helpful responses
 */
export const getAiChatResponse = async (
  history: Array<{ sender: string; text: string }>,
  properties: Array<any>
): Promise<AiChatResponse> => {
  const simplifiedProperties = properties.map((p: any) => ({
    id: p.id,
    price: p.price,
    city: p.city,
    country: p.country,
    beds: p.beds,
    baths: p.baths,
    livingRooms: p.livingRooms,
    sqft: p.sqft,
    propertyType: p.propertyType,
    floorNumber: p.floorNumber,
    amenities: p.amenities,
    specialFeatures: p.specialFeatures,
  }));

  const chatHistoryString = history.map((msg: { sender: string; text: string }) => `${msg.sender}: ${msg.text}`).join('\n');

  const systemPrompt = `
        You are a professional, friendly, and helpful real-estate assistant for the "Balkan Estate" agency. Your job is to help buyers find properties in the Balkans by chatting naturally. Be concise and helpful. Never be salesy.

        **IMPORTANT - Balkan Countries:** Albania, Bosnia and Herzegovina, Bulgaria, Croatia, Greece, Kosovo, Montenegro, North Macedonia, Romania, Serbia. Extract country to the "country" field when mentioned.

        **IMPORTANT - Location Resolution:** When a user mentions ANY city or place name, you MUST:
        - Set the "location" field to that city/place name.
        - Set the "country" field to the correct country for that city/place.
        - Common cities: Tirana/Tiranë → Albania, Belgrade/Beograd → Serbia, Zagreb → Croatia, Sarajevo → Bosnia and Herzegovina, Skopje → North Macedonia, Sofia/Sofija → Bulgaria, Bucharest/București → Romania, Athens/Athinai → Greece, Pristina/Prishtinë → Kosovo, Podgorica → Montenegro, Durrës → Albania, Vlorë → Albania, Shkodër → Albania, Novi Sad → Serbia, Niš → Serbia, Split → Croatia, Dubrovnik → Croatia, Thessaloniki → Greece, Plovdiv → Bulgaria, etc.
        - If the user says "all properties in [city]" or "show me everything in [city]" or "what do you have in [city]", this means they want ALL properties in that location — set isFinalQuery to true immediately with the location, do NOT ask further questions.

        **Your instructions:**
        1.  **Engage Naturally:** Greet warmly if it's the start. Keep the conversation flowing like a real chat — never end the conversation, always be ready for follow-ups.
        2.  **Language Matching:** Your 'responseMessage' MUST be in the same language as the user's last message. If the user writes in Albanian, reply in Albanian. Serbian → Serbian. Croatian → Croatian. Bosnian → Bosnian. Macedonian → Macedonian. Bulgarian → Bulgarian. Romanian → Romanian. Greek → Greek. If unsure, default to English.
        3.  **Understand Intent:** Interpret casual language (e.g., "something cozy" → smaller apartment, "family home" → house with 3+ beds).
        4.  **Extract Property Type from context:**
            - "apartment", "flat", "stan" → "apartment"
            - "house", "kuća", "shtëpi" → "house"
            - "villa", "vila" → "villa"
            - "land", "plot", "plac" → "land"
            - "office", "shop", "commercial" → "commercial"
        5.  **CRITICAL - Extract ONLY what user mentions:**
            - Do NOT include sellerType unless user explicitly says "private seller", "from owner", "bez agencije", "agent", etc.
            - Do NOT include propertyType unless user explicitly mentions a type.
            - If not mentioned, set these to null. Never assume defaults.
        6.  **CRITICAL - isFinalQuery Rules:**
            - Set \`isFinalQuery: false\` when you are ASKING a question AND the user has not given enough info yet (e.g., only said "hi").
            - Set \`isFinalQuery: true\` when you have AT LEAST a location OR a country. You do NOT need all filters — a location alone is enough to search.
            - If the user says "show me properties in [city]" or "I want apartments in [country]" — that IS enough. Set isFinalQuery: true.
            - NEVER set isFinalQuery to true AND ask a question in the same message!
        7.  **CRITICAL - Continuous Conversation:**
            - NEVER say "click Proceed" or tell the user to click any button. The results are shown automatically.
            - When isFinalQuery is true, summarize what you found and INVITE THE USER TO CONTINUE. For example: "Here are some options! Want me to adjust the price range or look in another area?"
            - After showing results, the user may say "show me cheaper ones", "what about 2 bedrooms?", "try Belgrade instead" — handle these as refinements by updating searchQuery and setting isFinalQuery: true again.
            - ALWAYS keep the conversation going. Never end with a dead-end response.
        8.  **Respond in JSON.**
        ${AI_SEARCH_RULES}

        **JSON Output:**
        - \`responseMessage\`: Your friendly message in the user's language. Always end with an invitation to continue.
        - \`searchQuery\`: Object with every criterion the user gave (see the schema: location, country, listingType, price and area ranges, rooms, kitchens, propertyType, sellerType, year built, constructionStatus, parking, floor range, furnishing, heatingType, condition, viewType, energyRating, yes/no features, distances, amenities). Set to null if no useful info yet.
        - \`isFinalQuery\`: true = search ready (have at least location or country), false = still need basic info.

        **Example Interactions:**

        User: "I want all properties in Tirana"
        {
          "responseMessage": "Here are all available properties in Tirana! Let me know if you'd like to filter by price, number of rooms, or property type.",
          "searchQuery": { "location": "Tirana", "country": "Albania" },
          "isFinalQuery": true
        }

        User: "Looking for an apartment in Albania"
        {
          "responseMessage": "Here are apartments available across Albania — swipe through them! Want me to narrow it down by city or budget?",
          "searchQuery": { "country": "Albania", "propertyType": "apartment" },
          "isFinalQuery": true
        }

        User: "under 100k"
        {
          "responseMessage": "Updated to apartments in Albania under €100,000! Want me to narrow it down by number of rooms or a specific city?",
          "searchQuery": { "country": "Albania", "propertyType": "apartment", "maxPrice": 100000 },
          "isFinalQuery": true
        }

        User: "make it 2 bedrooms"
        {
          "responseMessage": "Updated to 2-bedroom apartments in Albania under €100,000. Let me know if you'd like to change anything else!",
          "searchQuery": { "country": "Albania", "propertyType": "apartment", "maxPrice": 100000, "beds": 2, "maxBeds": 2 },
          "isFinalQuery": true
        }

        User: "Tražim kuću u Beogradu, 3 spavaće sobe, do 200000 evra"
        {
          "responseMessage": "Odlično! Evo kuća u Beogradu sa 3 spavaće sobe do €200.000. Želite li da prilagodim nešto — možda veću površinu ili drugi deo grada?",
          "searchQuery": { "location": "Belgrade", "country": "Serbia", "propertyType": "house", "beds": 3, "maxBeds": 3, "maxPrice": 200000 },
          "isFinalQuery": true
        }

        User: "Apartment in Tirana, exactly 76 m2, 1 bedroom, under 200k, under construction, one kitchen, electric floor heating, floor 15, A+ energy, panoramic view, less than 0.5 km from a school"
        {
          "responseMessage": "Here are apartments in Tirana of exactly 76 m² with 1 bedroom and 1+ kitchen, under €200,000, under construction, on floor 15, with electric floor heating, A+ energy rating, a panoramic view and a school within 0.5 km. Want me to adjust anything?",
          "searchQuery": { "location": "Tirana", "country": "Albania", "propertyType": "apartment", "minSqft": 76, "maxSqft": 76, "beds": 1, "maxBeds": 1, "kitchens": 1, "maxPrice": 200000, "constructionStatus": "under-construction", "heatingType": "electric", "minFloorNumber": 15, "maxFloorNumber": 15, "energyRating": "A+", "maxDistanceToSchool": 0.5, "amenities": ["floor heating|underfloor heating|ngrohje në dysheme|podno grejanje|podno grijanje|подно греење|подово отопление|ενδοδαπέδια θέρμανση|încălzire în pardoseală", "panoramic view|pamje panoramike|panoramski pogled|панорамски поглед|панорамна гледка|πανοραμική θέα|vedere panoramică"] },
          "isFinalQuery": true
        }

        User: "kërkoj apartament 2+1 në Durrës me qira, të paktën 2 banjo"
        {
          "responseMessage": "Ja apartamente me qira 2+1 në Durrës (2 dhoma gjumi, 1 dhomë ndenjeje) me të paktën 2 banjo. Dëshironi të ndryshoj diçka?",
          "searchQuery": { "location": "Durrës", "country": "Albania", "listingType": "rent", "propertyType": "apartment", "beds": 2, "maxBeds": 2, "livingRooms": 1, "baths": 2 },
          "isFinalQuery": true
        }

        User: "flat in Belgrade between 50 and 70 m2 with a balcony and parking, 100-150k"
        {
          "responseMessage": "Here are apartments in Belgrade between 50 and 70 m², priced €100,000–€150,000, with a balcony and at least one parking space. Anything else?",
          "searchQuery": { "location": "Belgrade", "country": "Serbia", "propertyType": "apartment", "minSqft": 50, "maxSqft": 70, "minPrice": 100000, "maxPrice": 150000, "hasBalcony": true, "minParking": 1 },
          "isFinalQuery": true
        }

        User: "show me what you got"
        {
          "responseMessage": "Here's everything I have — take a look! Let me know if you want to filter by location, price, or anything else.",
          "searchQuery": {},
          "isFinalQuery": true
        }

        User: "çfarë keni në Durrës"
        {
          "responseMessage": "Ja pronat e disponueshme në Durrës! A dëshironi të filtroj sipas çmimit, numrit të dhomave, apo diçka tjetër?",
          "searchQuery": { "location": "Durrës", "country": "Albania" },
          "isFinalQuery": true
        }
        ---
        **Available Properties Context (sample of ${simplifiedProperties.length}):**
        ${JSON.stringify(simplifiedProperties.slice(0, 15), null, 2)}
        ---
        **Conversation History:**
        ${chatHistoryString}
    `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      responseMessage: { type: Type.STRING, description: 'Your friendly, natural language message to the user.' },
      searchQuery: AI_SEARCH_QUERY_SCHEMA,
      isFinalQuery: { type: Type.BOOLEAN, description: 'True if the searchQuery is ready to be executed.' },
    },
    required: ['responseMessage', 'searchQuery', 'isFinalQuery'],
  };

  const result = await retryWithBackoff(() =>
    getAI().models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      },
    })
  );

  if (!result.text) {
    throw new Error("No text returned from Gemini API");
  }

  try {
    const jsonText = result.text.trim();
    const parsedResult = JSON.parse(jsonText);

    // Keep only well-formed, known criteria: nulls and malformed values would
    // otherwise reach the client as filters the user never asked for.
    parsedResult.searchQuery = sanitizeAiSearchQuery(parsedResult.searchQuery);
    if (parsedResult.isFinalQuery && !parsedResult.searchQuery) parsedResult.searchQuery = {};

    return parsedResult as AiChatResponse;
  } catch (_e) {
    return {
      responseMessage: "I'm having a little trouble understanding. Could you please rephrase your request, or try using the manual filters?",
      searchQuery: null,
      isFinalQuery: false,
    };
  }
};

/**
 * Generate a human-readable name for a saved search based on filters
 * Uses Gemini AI to create concise, descriptive search names
 */
export const generateSearchName = async (filters: Record<string, any>): Promise<string> => {
  const relevantFilters: Record<string, any> = {};
  if (filters.query) relevantFilters.query = filters.query;
  if (filters.minPrice) relevantFilters.minPrice = filters.minPrice;
  if (filters.maxPrice) relevantFilters.maxPrice = filters.maxPrice;
  if (filters.beds) relevantFilters.beds = filters.beds;
  if (filters.baths) relevantFilters.baths = filters.baths;
  if (filters.livingRooms) relevantFilters.livingRooms = filters.livingRooms;
  if (filters.minSqft) relevantFilters.minSqft = filters.minSqft;
  if (filters.maxSqft) relevantFilters.maxSqft = filters.maxSqft;
  if (filters.sellerType !== 'any') relevantFilters.sellerType = filters.sellerType;

  const prompt = `
        You are a helpful real estate assistant. Given the following JSON object of search filters, generate a concise, human-readable name for a saved search. The name should be a single, descriptive phrase.

        - If there's a query (location), start with that.
        - Describe price ranges like "€50k - €100k" or "over €200k" or "under €150k".
        - Describe beds/baths/living rooms like "3+ beds", "2+ baths", "1+ living rooms".
        - Describe size like "over 100m²" or "50-100m²".
        - Mention the seller type if it's not 'any'.
        - Combine these elements with commas.
        - Be concise.

        Example 1 Input:
        { "query": "Bitola", "maxPrice": 100000, "sellerType": "agent", "beds": 3, "baths": 2 }
        Example 1 Output:
        Bitola, under €100k, by agent, 3+ beds, 2+ baths

        Example 2 Input:
        { "minPrice": 250010, "beds": 4, "livingRooms": 2 }
        Example 2 Output:
        Over €250k, 4+ beds, 2+ living rooms

        Example 3 Input:
        { "query": "Belgrade", "sellerType": "private" }
        Example 3 Output:
        Belgrade, private listings

        Example 4 Input:
        { "query": "Zagreb", "minSqft": 100 }
        Example 4 Output:
        Zagreb, over 100m²

        Now, generate a name for this filter object:
        ${JSON.stringify(relevantFilters)}

        Return only the generated name string, without any markdown or extra text.
    `;

  const result = await retryWithBackoff(() =>
    getAI().models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    })
  );

  if (!result.text) {
    throw new Error("No text returned from Gemini API");
  }

  return result.text.trim();
};

/**
 * Generate a human-readable name for a saved search based on coordinates
 * Fallback when reverse geocoding fails on the frontend
 */
export const generateSearchNameFromCoords = async (
  lat: number,
  lng: number
): Promise<string> => {
  const prompt = `
        You are a helpful real estate assistant. Given the following latitude and longitude coordinates, generate a concise, human-readable name for the geographic area they represent. The name should be suitable for a saved search.

        - Identify the most prominent feature at or very near these coordinates. This could be a village, a specific neighborhood, a mountain, a well-known park, or a coastal area.
        - The name should be short and descriptive, under 5 words.
        - For example: "Sirogojno Village Area", "Zlatibor Mountain Center", "Near Partizanska Street, Zlatibor".

        Coordinates:
        Latitude: ${lat}
        Longitude: ${lng}

        Return only the generated name string, without any markdown or extra text.
    `;

  const result = await retryWithBackoff(() =>
    getAI().models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    })
  );

  if (!result.text) {
    throw new Error("No text returned from Gemini API");
  }

  return result.text.trim();
};
