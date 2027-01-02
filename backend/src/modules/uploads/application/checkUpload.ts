import { AppError } from '../../../shared/http/coded';
import { fileTypeOf } from '../domain/fileTypes';
import { hasActiveParts } from '../domain/pdfCheck';
import { UPLOAD_POLICIES, type UploadKind } from '../domain/uploadPolicies';
import { scanUpload } from './scanner';

/** Why a file was turned away: the answer for the person, and the reason for the log. */
export class UploadRefusal extends AppError {
  constructor(statusCode: number, code: string, message: string, public readonly reason: string) { super(statusCode, code, message); }
}

/** Checks what a file really is before anything reads, decodes or stores it. */
export const checkUpload = async (kind: UploadKind, file: Buffer): Promise<void> => {
  const { types, refusal } = UPLOAD_POLICIES[kind];
  const type = fileTypeOf(file);
  if (!type || !(types as readonly string[]).includes(type)) throw new UploadRefusal(400, 'IMAGE_TYPE', refusal, `content is ${type ?? 'unknown'}`);
  if (type === 'pdf' && hasActiveParts(file)) {
    throw new UploadRefusal(422, 'FILE_REFUSED', 'This PDF contains a script or another file. Please upload a plain PDF or a photo.', 'pdf with active parts');
  }
  const finding = await scanUpload(file, { kind, type });
  if (finding) throw new UploadRefusal(422, 'FILE_REFUSED', 'This file was refused by our safety check.', `scanner: ${finding}`);
};
