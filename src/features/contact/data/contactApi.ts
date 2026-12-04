import { apiRequest, publicUploadRequest } from '@/src/infrastructure/api';
import type { ContactInquiry, ContactSubmitResponse } from '../domain/contact';

/** Send the contact form (visitors may not be signed in). */
export const sendContactInquiry = (inquiry: ContactInquiry): Promise<ContactSubmitResponse> =>
  apiRequest<ContactSubmitResponse>('/inquiries/contact', { method: 'POST', body: inquiry });

/** Upload an advertising creative for an advertising request. Returns the hosted URL. */
export const uploadAdvertisingImage = (file: File): Promise<{ url: string }> => {
  const form = new FormData();
  form.append('image', file);
  return publicUploadRequest<{ url: string }>('/inquiries/advertising-image', form);
};
