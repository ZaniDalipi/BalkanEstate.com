/** The add/edit credential form: its fields, the checks before saving, and what is sent. */
import { fromISODate, toISODate } from '@/src/shared/utils/dmyDate';
import { isValidDMY } from './credentialDates';
import type { Credential, CredentialType } from './credential';

export interface CredentialFormData {
  type: CredentialType;
  title: string;
  issuer: string;
  issueNumber: string;
  /** DD/MM/YYYY as typed. */
  issueDate: string;
  /** DD/MM/YYYY as typed. */
  expiryDate: string;
  isPublic: boolean;
}

export type CredentialField = 'title' | 'issuer' | 'file' | 'issueDate' | 'expiryDate';

/** A problem with a field: the translation key and its English text. */
export interface FieldProblem {
  key: string;
  fallback: string;
}

export type CredentialFormErrors = Partial<Record<CredentialField, FieldProblem>>;

/** What the upload needs to know about the chosen file. */
export interface DocumentFile {
  size: number;
  type: string;
}

export const FILE_SIZE_LIMIT = 10 * 1024 * 1024; // 10MB
export const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

export const EMPTY_CREDENTIAL_FORM: CredentialFormData = {
  type: 'certification', title: '', issuer: '', issueNumber: '', issueDate: '', expiryDate: '', isPublic: true,
};

const asDMY = (date: string | undefined): string => (date ? fromISODate(new Date(date).toISOString().split('T')[0]) : '');

/** The form filled from a saved credential, dates as DD/MM/YYYY. */
export const formFromCredential = (cred: Credential): CredentialFormData => ({
  type: cred.type,
  title: cred.title,
  issuer: cred.issuer,
  issueNumber: cred.issueNumber || '',
  issueDate: asDMY(cred.issueDate),
  expiryDate: asDMY(cred.expiryDate),
  isPublic: cred.isPublic,
});

const p = (key: string, fallback: string): FieldProblem => ({ key: `profilePage.credentials.validation.${key}`, fallback });

/** Why the chosen document can't be uploaded, if it can't. */
export const documentProblem = (file: DocumentFile): FieldProblem | null => {
  if (file.size > FILE_SIZE_LIMIT) return p('fileTooLarge', 'File must be under 10 MB');
  if (!ALLOWED_FILE_TYPES.includes(file.type)) return p('fileTypeNotAllowed', 'Only images (JPG, PNG, WebP) and PDFs are allowed');
  return null;
};

const titleProblem = (title: string): FieldProblem | undefined => {
  const v = title.trim();
  if (!v) return p('titleRequired', 'Title is required');
  if (v.length < 3) return p('titleMinLength', 'Title must be at least 3 characters');
  if (v.length > 120) return p('titleMaxLength', 'Title must be under 120 characters');
  return undefined;
};

const issuerProblem = (issuer: string): FieldProblem | undefined => {
  const v = issuer.trim();
  if (!v) return p('issuerRequired', 'Issuing organization is required');
  if (v.length < 2) return p('issuerMinLength', 'Organization name must be at least 2 characters');
  return undefined;
};

const expiryProblem = (issueDate: string, expiryDate: string): FieldProblem | undefined => {
  if (!expiryDate) return undefined;
  if (!isValidDMY(expiryDate)) return p('expiryDateFormat', 'Use DD/MM/YYYY format');
  if (issueDate && isValidDMY(issueDate)) {
    const exp = toISODate(expiryDate);
    const iss = toISODate(issueDate);
    if (exp && iss && new Date(exp) <= new Date(iss)) return p('expiryAfterIssue', 'Expiry date must be after the issue date');
  }
  return undefined;
};

/** Every problem with the form; empty when it can be saved. */
export const validateCredentialForm = (form: CredentialFormData, file: DocumentFile | null): CredentialFormErrors => {
  const errors: CredentialFormErrors = {
    title: titleProblem(form.title),
    issuer: issuerProblem(form.issuer),
    file: (file && documentProblem(file)) || undefined,
    issueDate: form.issueDate && !isValidDMY(form.issueDate) ? p('issueDateFormat', 'Use DD/MM/YYYY format') : undefined,
    expiryDate: expiryProblem(form.issueDate, form.expiryDate),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as CredentialFormErrors;
};

/** What the API receives: the dates as YYYY-MM-DD ('' when not given). */
export const credentialPayload = (form: CredentialFormData): CredentialFormData => ({
  ...form,
  issueDate: form.issueDate ? toISODate(form.issueDate) : '',
  expiryDate: form.expiryDate ? toISODate(form.expiryDate) : '',
});
