/**
 * Buyer inquiries about a whole residence, from the contact section of its
 * public page: "tell me about the 2-bedroom homes". Saved and emailed exactly
 * like a unit inquiry (deliverDevelopmentInquiry), honoured only for a
 * published residence that accepts inquiries.
 */
import mongoose from 'mongoose';
import { createLogger } from '../../../infrastructure/logging/logger';
import { ValidationError } from './developmentService';
import { loadPublishedDevelopment } from './developmentPublicService';
import { InquiriesDisabledError, deliverDevelopmentInquiry, validateUnitInquiry } from './unitInquiryService';

const log = createLogger('ResidenceInquiryService');

/** Bedrooms a buyer can ask about: 0 is a studio, MAX_BEDROOMS means "that many or more". */
export const MAX_BEDROOMS = 10;

/** The optional "interested in" choice: a whole number of bedrooms, 0–10. */
export const normalizeBedrooms = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > MAX_BEDROOMS) {
    throw new ValidationError('bedrooms must be a whole number from 0 to 10', { code: 'FIELD_RANGE', field: 'bedrooms', params: { min: 0, max: MAX_BEDROOMS } });
  }
  return n;
};

/** The inquiry's subject as the owner reads it in their inbox (English, like the email). */
export const residenceInquirySubject = (name: string, bedrooms?: number): string =>
  bedrooms === undefined ? `${name} — General inquiry` : `${name} — ${bedrooms === 0 ? 'Studio' : `${bedrooms}-bedroom`} inquiry`;

export const sendResidenceInquiry = async (params: {
  slug: unknown;
  payload: unknown;
  buyerId?: mongoose.Types.ObjectId | string;
}): Promise<{ inquiryId: string }> => {
  const development = await loadPublishedDevelopment(params.slug);
  if (development.allowUnitInquiries === false) throw new InquiriesDisabledError();

  const input = validateUnitInquiry(params.payload);
  const raw = (params.payload && typeof params.payload === 'object' ? params.payload : {}) as Record<string, unknown>;
  const bedrooms = normalizeBedrooms(raw.bedrooms);

  const inquiryId = await deliverDevelopmentInquiry({
    development,
    input,
    subject: residenceInquirySubject(development.name, bedrooms),
    buyerId: params.buyerId,
  });
  log.info(`Residence inquiry ${inquiryId} saved for development ${String(development._id)}`);
  return { inquiryId };
};
