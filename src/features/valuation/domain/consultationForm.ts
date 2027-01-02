import { validateFullPhone } from '@/src/shared/phone';
/** Client-side validation of the consultation request (the server validates again). */

export interface ConsultationDraft {
  fullName: string;
  email: string;
  phone: string;
  contactMethod: 'email' | 'phone' | 'whatsapp' | 'viber';
  contactTime: 'morning' | 'afternoon' | 'evening' | 'any';
  preferredLanguage: string;
  timeframe: string;
  message: string;
  agentIds: string[];
  shareProperty: boolean;
  shareContact: boolean;
  shareExactAddress: boolean;
  marketing: boolean;
  /** Honeypot: humans never see or fill it. */
  website: string;
}

export const emptyConsultation = (language: string, timeframe = ''): ConsultationDraft => ({
  fullName: '', email: '', phone: '', contactMethod: 'email', contactTime: 'any', preferredLanguage: language,
  timeframe, message: '', agentIds: [], shareProperty: false, shareContact: false, shareExactAddress: false, marketing: false, website: '',
});

export type ConsultationError = { field: keyof ConsultationDraft; key: string; fallback: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateConsultation(d: ConsultationDraft): ConsultationError | null {
  if (d.agentIds.length < 1 || d.agentIds.length > 3) return { field: 'agentIds', key: 'v2.lead.errors.agents', fallback: 'Choose one to three professionals' };
  if (!d.fullName.trim()) return { field: 'fullName', key: 'v2.lead.errors.name', fallback: 'Enter your name' };
  if (!EMAIL.test(d.email.trim())) return { field: 'email', key: 'v2.lead.errors.email', fallback: 'Enter a valid email address' };
  if (d.contactMethod !== 'email' && !d.phone.trim()) return { field: 'phone', key: 'v2.lead.errors.phoneNeeded', fallback: 'A phone number is needed for this contact method' };
  if (validateFullPhone(d.phone, false)) return { field: 'phone', key: 'v2.lead.errors.phone', fallback: 'Enter a valid phone number' };
  if (!d.timeframe) return { field: 'timeframe', key: 'v2.lead.errors.timeframe', fallback: 'Choose a selling timeframe' };
  if (!d.shareProperty) return { field: 'shareProperty', key: 'v2.lead.errors.shareProperty', fallback: 'Allow sharing your property information to continue' };
  if (!d.shareContact) return { field: 'shareContact', key: 'v2.lead.errors.shareContact', fallback: 'Allow sharing your contact details to continue' };
  if (d.message.length > 1000) return { field: 'message', key: 'v2.lead.errors.message', fallback: 'Message is too long' };
  return null;
}

export function toConsultationBody(d: ConsultationDraft, consentVersion: string) {
  return {
    fullName: d.fullName.trim(), email: d.email.trim(), phone: d.phone.trim() || undefined,
    contactMethod: d.contactMethod, contactTime: d.contactTime, preferredLanguage: d.preferredLanguage,
    timeframe: d.timeframe, message: d.message.trim() || undefined, agentIds: d.agentIds, website: d.website || undefined,
    consent: { shareProperty: d.shareProperty, shareContact: d.shareContact, shareExactAddress: d.shareExactAddress, marketing: d.marketing, version: consentVersion },
  };
}
