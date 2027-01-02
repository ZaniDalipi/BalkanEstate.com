import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getR2Client, getR2Config } from '../../../infrastructure/storage/r2';
import MediaAsset from '../infrastructure/models/MediaAsset';
import { fileTypeOf } from '../../uploads';
import { registerFileUpload } from './storageAccessPolicy';
import { uploadImage } from './mediaService';
import { mediaFolder, newPhotoId, photoKey } from '../domain/mediaKeys';
import { resolveMediaNames } from '../infrastructure/mediaNames';
import { cacheControlFor, storedUrlFor, PDF_FILE } from '../infrastructure/r2MediaStore';

export interface StoredDocument { url: string; publicId: string }
interface DocumentOwner { userId: string; type: 'license' | 'credential' }

/** A PDF cannot be redrawn like a photo, so it is kept as it came: private, and only ever handed out as a download. */
const storePdf = async (file: Buffer, { userId, type }: DocumentOwner): Promise<StoredDocument> => {
  const config = getR2Config();
  if (!config) throw new Error('R2 is not configured');
  const key = photoKey(mediaFolder(type, await resolveMediaNames({ userId })), newPhotoId());
  await getR2Client().send(new PutObjectCommand({
    Bucket: config.privateBucket,
    Key: `${key}/${PDF_FILE}`,
    Body: file,
    ContentType: 'application/pdf',
    ContentDisposition: 'attachment; filename="document.pdf"',
    CacheControl: cacheControlFor(key, 'private'),
  }));
  await MediaAsset.create({ key, bucket: 'private', kind: type, status: 'active', ownerId: userId, files: [PDF_FILE], bytes: file.length, totalBytes: file.length });
  const url = storedUrlFor(key, 'private');
  await registerFileUpload({ publicId: key, url, userId, fileType: type, mimeType: 'application/pdf', bytes: file.length });
  return { url, publicId: key };
};

/** Stores a licence or certificate, a photo or a PDF, where only its owner and staff can open it. */
export const uploadDocument = async (file: Buffer, owner: DocumentOwner): Promise<StoredDocument> =>
  fileTypeOf(file) === 'pdf' ? storePdf(file, owner) : uploadImage(file, { ...owner, maxWidth: 2000, maxHeight: 2000 });
