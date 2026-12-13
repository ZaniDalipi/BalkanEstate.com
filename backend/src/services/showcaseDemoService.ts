import mongoose from 'mongoose';
import SiteContent, { type ISiteContent } from '../models/SiteContent';
import { uploadMedia, uploadClip, deleteImage } from './mediaService';
import { sniffVideo } from '../utils/sniffVideo';

/**
 * The home-page tablet demo: one short photo or video per platform feature,
 * uploaded by an admin. Stored as SiteContent in its own section, so the
 * public `/api/site-content/showcase-demo` route already serves it.
 */
export const SHOWCASE_SECTION = 'showcase-demo';
export const SHOWCASE_FEATURES = ['aiSearch', '3dMap', 'messaging', 'valuation', 'calculators', 'promotions', 'languages', 'profiles'] as const;
export type ShowcaseFeature = (typeof SHOWCASE_FEATURES)[number];

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
const MAX_CAPTION = 140;

export type Result<T> = { ok: true; value: T } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): { ok: false; status: number; error: string } => ({ ok: false, status, error });

export interface SlideFields {
  feature?: ShowcaseFeature;
  caption?: string;
  order?: number;
  isActive?: boolean;
}

/** Checks the editable fields of a slide. `requireFeature` on create. */
export const validateSlideFields = (body: Record<string, unknown>, requireFeature: boolean): Result<SlideFields> => {
  const out: SlideFields = {};
  if (body.feature !== undefined || requireFeature) {
    if (typeof body.feature !== 'string' || !(SHOWCASE_FEATURES as readonly string[]).includes(body.feature)) {
      return fail(400, `Choose which feature this shows (${SHOWCASE_FEATURES.join(', ')})`);
    }
    out.feature = body.feature as ShowcaseFeature;
  }
  if (body.caption !== undefined) {
    if (typeof body.caption !== 'string') return fail(400, 'The caption must be text');
    const caption = body.caption.trim();
    if (caption.length > MAX_CAPTION) return fail(400, `Keep the caption under ${MAX_CAPTION} characters`);
    out.caption = caption;
  }
  if (body.order !== undefined) {
    const order = Number(body.order);
    if (!Number.isInteger(order) || order < 0 || order > 999) return fail(400, 'The order must be a whole number from 0 to 999');
    out.order = order;
  }
  if (body.isActive !== undefined) {
    if (body.isActive !== true && body.isActive !== false && body.isActive !== 'true' && body.isActive !== 'false') {
      return fail(400, 'Shown must be true or false');
    }
    out.isActive = body.isActive === true || body.isActive === 'true';
  }
  return { ok: true, value: out };
};

export interface UploadedFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

interface StoredMedia {
  type: 'image' | 'video';
  url: string;
  publicId: string;
}

/** Checks what the file really is and stores it: photos get every size, videos are kept as they are. */
export const storeSlideMedia = async (file: UploadedFile | undefined, userId: string): Promise<Result<StoredMedia>> => {
  if (!file) return fail(400, 'Add a photo or a short video');
  const video = sniffVideo(file.buffer);
  if (video) {
    if (file.size > MAX_VIDEO_BYTES) return fail(413, 'Keep the video under 40 MB — a short clip of a few seconds');
    const stored = await uploadClip(file.buffer, 'site-content', { userId }, { name: `clip.${video.ext}`, contentType: video.contentType });
    return { ok: true, value: { type: 'video', url: stored.url, publicId: stored.publicId } };
  }
  if (!file.mimetype.startsWith('image/')) return fail(400, 'Upload a photo (JPG, PNG, WebP) or a video (MP4, WebM, MOV)');
  if (file.size > MAX_IMAGE_BYTES) return fail(413, 'Keep the photo under 10 MB');
  try {
    const stored = await uploadMedia(file.buffer, 'site-content', { userId }, { maxWidth: 1920, maxHeight: 1080 });
    return { ok: true, value: { type: 'image', url: stored.url, publicId: stored.publicId } };
  } catch {
    return fail(400, 'That photo could not be read — try a JPG, PNG or WebP');
  }
};

export const listSlides = () => SiteContent.find({ section: SHOWCASE_SECTION }).sort({ order: 1, createdAt: 1 }).lean();

export const createSlide = async (fields: SlideFields, media: StoredMedia, userId: string): Promise<ISiteContent> =>
  SiteContent.create({
    key: `${SHOWCASE_SECTION}-${new mongoose.Types.ObjectId().toHexString()}`,
    section: SHOWCASE_SECTION,
    contentType: 'feature',
    type: media.type,
    url: media.url,
    publicId: media.publicId,
    title: fields.feature,
    category: fields.feature,
    description: fields.caption ?? '',
    order: fields.order ?? 0,
    isActive: fields.isActive ?? true,
    createdBy: userId,
  });

const slideUpdate = (fields: SlideFields): Record<string, unknown> => ({
  ...(fields.feature ? { category: fields.feature, title: fields.feature } : {}),
  ...(fields.caption !== undefined ? { description: fields.caption } : {}),
  ...(fields.order !== undefined ? { order: fields.order } : {}),
  ...(fields.isActive !== undefined ? { isActive: fields.isActive } : {}),
});

export const updateSlide = (id: string, fields: SlideFields) =>
  SiteContent.findOneAndUpdate({ _id: id, section: SHOWCASE_SECTION }, { $set: slideUpdate(fields) }, { new: true });

/** Swaps a slide's photo or video, then removes the old file. Null when there is no such slide. */
export const replaceSlideMedia = async (id: string, media: StoredMedia) => {
  const old = await SiteContent.findOneAndUpdate(
    { _id: id, section: SHOWCASE_SECTION },
    { $set: { type: media.type, url: media.url, publicId: media.publicId } }
  );
  if (!old) {
    await deleteImage(media.publicId);
    return null;
  }
  if (old.publicId) await deleteImage(old.publicId);
  return SiteContent.findById(id);
};

/** Removes a slide and its file. False when there is no such slide. */
export const deleteSlide = async (id: string): Promise<boolean> => {
  const slide = await SiteContent.findOneAndDelete({ _id: id, section: SHOWCASE_SECTION });
  if (!slide) return false;
  if (slide.publicId) await deleteImage(slide.publicId);
  return true;
};
