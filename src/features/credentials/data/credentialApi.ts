import { apiRequest, uploadRequest } from '@/src/infrastructure/api';
import type { Credential } from '../domain/credential';

/** Credentials are optional: "not found" and "forbidden" read as none. */
const isAbsent = (error: unknown): boolean => {
  const status = (error as { statusCode?: number } | null)?.statusCode;
  return status === 404 || status === 403;
};

export const getCredentials = async (): Promise<Credential[]> => {
  try {
    const data = await apiRequest<{ credentials: Credential[] }>('/credentials', {
      requiresAuth: true,
      encryptResponse: true,
    });
    return data.credentials || [];
  } catch (error) {
    if (isAbsent(error)) return [];
    throw error;
  }
};

export const getAgentPublicCredentials = async (agentId: string): Promise<Credential[]> => {
  try {
    const data = await apiRequest<{ credentials: Credential[] }>(`/credentials/agent/${agentId}`);
    return data.credentials || [];
  } catch (error) {
    if (isAbsent(error)) return [];
    throw error;
  }
};

export const addCredential = async (
  credential: { type: string; title: string; issuer: string; issueNumber?: string; issueDate?: string; expiryDate?: string; isPublic?: boolean },
  documentFile?: File
): Promise<Credential> => {
  const formData = new FormData();
  formData.append('type', credential.type);
  formData.append('title', credential.title);
  formData.append('issuer', credential.issuer);
  if (credential.issueNumber) formData.append('issueNumber', credential.issueNumber);
  if (credential.issueDate) formData.append('issueDate', credential.issueDate);
  if (credential.expiryDate) formData.append('expiryDate', credential.expiryDate);
  if (credential.isPublic !== undefined) formData.append('isPublic', String(credential.isPublic));
  if (documentFile) formData.append('document', documentFile);

  const data = await uploadRequest<{ credential: Credential }>('/credentials', formData);
  return data.credential;
};

export const updateCredential = async (
  credentialId: string,
  credential: { title?: string; issuer?: string; issueNumber?: string; issueDate?: string; expiryDate?: string; isPublic?: boolean },
  documentFile?: File
): Promise<Credential> => {
  const formData = new FormData();
  if (credential.title) formData.append('title', credential.title);
  if (credential.issuer) formData.append('issuer', credential.issuer);
  if (credential.issueNumber !== undefined) formData.append('issueNumber', credential.issueNumber);
  if (credential.issueDate !== undefined) formData.append('issueDate', credential.issueDate);
  if (credential.expiryDate !== undefined) formData.append('expiryDate', credential.expiryDate);
  if (credential.isPublic !== undefined) formData.append('isPublic', String(credential.isPublic));
  if (documentFile) formData.append('document', documentFile);

  const data = await uploadRequest<{ credential: Credential }>(`/credentials/${credentialId}`, formData, 0, 'PUT');
  return data.credential;
};

export const deleteCredential = async (credentialId: string): Promise<void> => {
  await apiRequest(`/credentials/${credentialId}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
};

/**
 * Open a privately stored document in a new tab. The tab is opened first
 * (synchronously, so popup blockers allow it), then pointed at the signed link.
 */
export const openPrivateDocument = async (publicId: string): Promise<void> => {
  // No 'noopener' here: with it window.open returns null and the tab can't be pointed anywhere.
  const tab = window.open('', '_blank');
  if (tab) tab.opener = null;
  try {
    const { url } = await apiRequest<{ url: string }>(`/files/signed-url/${publicId}`, { requiresAuth: true });
    if (tab) tab.location.href = url;
    else window.open(url, '_blank', 'noopener,noreferrer');
  } catch (error) {
    tab?.close();
    throw error;
  }
};
