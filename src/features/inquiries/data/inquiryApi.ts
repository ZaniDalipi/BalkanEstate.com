import { apiRequest } from '@/src/infrastructure/api';
import type { AgentInquiry, InquiryReceipt, PropertyInquiry } from '../domain/inquiry';

/** A question to the seller of one listing (visitors may not be signed in). */
export const sendPropertyInquiry = (inquiry: PropertyInquiry): Promise<InquiryReceipt> =>
  apiRequest<InquiryReceipt>('/inquiries/property', { method: 'POST', body: inquiry });

/** A message to an agent. */
export const sendAgentInquiry = (inquiry: AgentInquiry): Promise<InquiryReceipt> =>
  apiRequest<InquiryReceipt>('/inquiries/agent', { method: 'POST', body: inquiry });
