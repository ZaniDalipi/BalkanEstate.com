/** What the visitor fills in, in any inquiry form. */
export interface InquiryContact {
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  message: string;
}

/** The part of the request body every inquiry shares. */
export interface InquiryBody {
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  message: string;
}

export interface PropertyInquiry extends InquiryBody {
  propertyId: string;
}

export interface AgentInquiry extends InquiryBody {
  agentId: string;
}

/** The server's answer: a confirmation and who received the inquiry. */
export interface InquiryReceipt {
  message: string;
  recipient: string;
}

/** The first problem with the form, named like its translation key, or null. */
export type InquiryProblem = 'nameRequired' | 'validEmailRequired' | 'messageRequired';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function inquiryProblem(v: InquiryContact): InquiryProblem | null {
  if (!v.buyerName.trim()) return 'nameRequired';
  if (!v.buyerEmail.trim() || !EMAIL.test(v.buyerEmail)) return 'validEmailRequired';
  if (!v.message.trim()) return 'messageRequired';
  return null;
}

/** Trimmed fields; an empty phone is left out. */
export function inquiryBody(v: InquiryContact, message = v.message.trim()): InquiryBody {
  return {
    buyerName: v.buyerName.trim(),
    buyerEmail: v.buyerEmail.trim(),
    buyerPhone: v.buyerPhone.trim() || undefined,
    message,
  };
}

/** "[BE-1001 - Sea view flat]\n\n<message>", so the seller knows which listing it is about. */
export function withListingReference(message: string, listing: { propertyId?: string; title?: string }): string {
  const refParts = [listing.propertyId, listing.title].filter((p): p is string => !!p);
  return refParts.length > 0 ? `[${refParts.join(' - ')}]\n\n${message}` : message;
}

/** The id the agent inquiry goes to: the agent's user, else their agent record. */
export function inquiryAgentId(agent: { id?: string; userId?: string; agentId?: string }): string {
  return String(agent.userId || agent.agentId || agent.id || '');
}

/** An agent inquiry message is at most this long. */
export const AGENT_MESSAGE_MAX = 1000;

export type AgentInquiryType = 'buy' | 'sell' | 'market' | '';
