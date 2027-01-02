/** media: what other modules may use. */
export { cloudinaryOriginalUrl } from './application/cloudinaryMigration';
export { runMediaRetention } from './application/mediaRetentionService';
export {
  cleanupOrphanedTempImages,
  compressImageForUpload,
  deleteAgencyMedia,
  deleteImage,
  deleteImages,
  deleteListingMedia,
  deleteUserPersonalMedia,
  isMediaStorageConfigured,
  mediaStorageNotConfiguredMessage,
  organizeListingMedia,
  uploadFromUrl,
  uploadImage,
  uploadMedia,
  uploadPropertyImages,
} from './application/mediaService';
export { isDraftListingKey } from './domain/mediaKeys';
export { slugify } from './domain/mediaNaming';
export { originalMediaUrl, originalR2PhotoUrl } from './domain/mediaUrl';
export { ImageProxyError, fetchExternalImage, getProxiedImage } from './infrastructure/imageProxyService';
export { storeImage, storedUrlFor } from './infrastructure/r2MediaStore';
export { isStoredMessagePhoto } from './application/storedAssets';
export { uploadDocument, type StoredDocument } from './application/documentUpload';
export { MAX_INPUT_PIXELS } from './infrastructure/imageVariants';
