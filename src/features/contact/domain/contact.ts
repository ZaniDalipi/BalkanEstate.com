/**
 * Contact Feature Types
 */

export interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  // Advertising requests only:
  adPage?: string;
  adPlacement?: string;
  adImageUrl?: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

export type ContactSubject =
  | 'general'
  | 'buying'
  | 'selling'
  | 'agency'
  | 'support'
  | 'partnership'
  | 'advertising';

export interface ContactSubmitResponse {
  message: string;
  inquiryId: string;
}

/** The body POST /inquiries/contact takes. */
export interface ContactInquiry {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  // Advertising requests only:
  adPage?: string;
  adPlacement?: string;
  attachmentUrl?: string;
}

/** Form values → request body; the advertising fields go only with an advertising request. */
export function toContactInquiry(data: ContactFormData): ContactInquiry {
  const isAd = data.subject === 'advertising';
  return {
    name: data.name,
    email: data.email,
    phone: data.phone || undefined,
    subject: data.subject,
    message: data.message,
    adPage: isAd ? data.adPage : undefined,
    adPlacement: isAd ? data.adPlacement : undefined,
    attachmentUrl: isAd ? data.adImageUrl : undefined,
  };
}

/**
 * Where the visitor came from: a "Your Ad Here" slot (?topic=advertise) or a
 * listing's "Report this listing" link (?topic=report&listing=<url>).
 */
export interface ContactTopic {
  topic: string | null;
  listing: string | null;
}

export function readContactTopic(search: string): ContactTopic {
  try {
    const params = new URLSearchParams(search);
    return { topic: params.get('topic'), listing: params.get('listing') };
  } catch {
    return { topic: null, listing: null };
  }
}
