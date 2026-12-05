/** A credential an agent shows on their profile: a licence, certification, award or membership. */

export type CredentialType = 'license' | 'certification' | 'award' | 'membership';
export type CredentialStatus = 'pending' | 'verified' | 'rejected' | 'expired';

export interface Credential {
  id: string;
  type: CredentialType;
  title: string;
  issuer: string;
  issueNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  documentUrl?: string;
  documentPublicId?: string;
  status: CredentialStatus;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

/** The order of the type cards in the form. */
export const CREDENTIAL_TYPES: readonly CredentialType[] = ['certification', 'license', 'membership', 'award'];

/** The agent's licence review state, shown as a banner to the agent themself. */
export type LicenseStatus = 'none' | 'pending' | 'verified' | 'rejected';

/**
 * True when a document is stored privately and must be opened through a
 * short-lived signed link (R2 private bucket: the stored URL points at the
 * API's /files/open/ route, which needs the auth header a plain link lacks).
 */
export const isPrivateDocumentUrl = (url?: string): boolean => !!url && url.includes('/files/open/');
