import type { NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { limiterFor } from '../../../infrastructure/rateLimiting';
import { withUploadErrors } from '../../../middleware/uploadErrors';
import { answerAppError } from '../../../shared/http/coded';
import { checkUpload, UploadRefusal } from '../application/checkUpload';
import { UPLOAD_POLICIES, type UploadKind } from '../domain/uploadPolicies';

const MAX_TEXT_FIELDS = 40;
const MAX_TEXT_BYTES = 256 * 1024;

/** Files stay in memory: nothing a visitor sends is ever written to the server's disk or named by them. */
const readerFor = (kind: UploadKind, maxFiles: number): multer.Multer => {
  const { mimeTypes, maxBytes, refusal } = UPLOAD_POLICIES[kind];
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: maxFiles, fields: MAX_TEXT_FIELDS, fieldSize: MAX_TEXT_BYTES },
    fileFilter: (_req, file, cb) => {
      if (mimeTypes.includes(file.mimetype)) cb(null, true);
      else cb(Object.assign(new Error(refusal), { code: 'IMAGE_TYPE' }));
    },
  });
};

const filesOf = (req: Request): Express.Multer.File[] => (req.file ? [req.file] : Array.isArray(req.files) ? req.files : []);
const accountOf = (req: Request): string | undefined => (req.user ? String((req.user as { _id?: unknown })._id) : undefined);

const checkContents = (kind: UploadKind) => async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    for (const file of filesOf(req)) await checkUpload(kind, file.buffer);
  } catch (error) {
    if (error instanceof UploadRefusal) recordSecurityEvent({ type: 'upload.rejected', userId: accountOf(req), req, details: { kind, reason: error.reason } });
    if (!answerAppError(error, res)) next(error);
    return;
  }
  next();
};

/** How many files, then the file itself, then what is in it. */
const readThenCheck = (read: RequestHandler, kind: UploadKind): RequestHandler[] =>
  [limiterFor('upload'), limiterFor('uploadDay'), read, checkContents(kind) as RequestHandler];

/** One file of the given kind, in the form field `field`, as `req.file`. */
export const acceptFile = (kind: UploadKind, field: string): RequestHandler[] =>
  readThenCheck(withUploadErrors(readerFor(kind, 1).single(field), { field, maxFiles: 1, maxFileSizeBytes: UPLOAD_POLICIES[kind].maxBytes }), kind);

/** Up to `max` files of the given kind, as `req.files`. */
export const acceptFiles = (kind: UploadKind, field: string, max: number): RequestHandler[] =>
  readThenCheck(withUploadErrors(readerFor(kind, max).array(field, max), { field, maxFiles: max, maxFileSizeBytes: UPLOAD_POLICIES[kind].maxBytes }), kind);
