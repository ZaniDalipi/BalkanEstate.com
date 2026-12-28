import { MAX_AI_IMAGE_SIZE_BYTES, MAX_PROPERTY_IMAGE_SIZE_BYTES } from '../../../config/uploadLimits';
import type { FileType } from './fileTypes';

export interface UploadPolicy {
  types: readonly FileType[];
  /** Types a browser may announce; checked before the file is read, the content after. */
  mimeTypes: readonly string[];
  maxBytes: number;
  /** The refusal, in words for the person who chose the file. */
  refusal: string;
}

const MB = 1024 * 1024;
const PHOTO_TYPES = ['jpeg', 'png', 'gif', 'webp', 'avif', 'tiff'] as const;
const mimes = (types: readonly FileType[]): string[] => types.map((type) => (type === 'pdf' ? 'application/pdf' : `image/${type}`));
const policy = (types: readonly FileType[], maxBytes: number, refusal: string): UploadPolicy => ({ types, mimeTypes: mimes(types), maxBytes, refusal });

const PHOTO_REFUSAL = 'Not an image! Please upload only images (JPEG, PNG, GIF, WebP, AVIF, TIFF).';

/** What each kind of upload accepts. A kind that is not listed cannot be uploaded. */
export const UPLOAD_POLICIES = {
  /** Listing photos, avatars, chat pictures, logos, advertising pictures. */
  photo: policy(PHOTO_TYPES, MAX_PROPERTY_IMAGE_SIZE_BYTES, PHOTO_REFUSAL),
  /** Articles, destinations and city pictures made by staff. */
  content: policy(PHOTO_TYPES, 10 * MB, PHOTO_REFUSAL),
  /** Photos given to the AI features. */
  aiPhoto: policy(PHOTO_TYPES, MAX_AI_IMAGE_SIZE_BYTES, PHOTO_REFUSAL),
  /** Residence covers, scenes, floor plans and gallery. */
  residence: policy(['jpeg', 'png', 'webp', 'avif'], 10 * MB, 'Only JPG, PNG, WebP or AVIF images are accepted'),
  /** One room of a home's 360° tour: a whole-sphere picture, so far more pixels than a photo. */
  panorama: policy(['jpeg', 'png', 'webp'], 25 * MB, 'Only JPG, PNG or WebP images are accepted'),
  /** Licences and certificates: a photo of the paper, or a PDF. Stored privately. */
  document: policy([...PHOTO_TYPES, 'pdf'], 10 * MB, 'Only images and PDF files are allowed'),
} as const satisfies Record<string, UploadPolicy>;

export type UploadKind = keyof typeof UPLOAD_POLICIES;
