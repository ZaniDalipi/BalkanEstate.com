/**
 * What a professional must tell us to record each referral step, and whether
 * the answer is usable. The server validates again; this only guides the form.
 */

export type ActionField = 'consultationAt' | 'listingId' | 'salePrice' | 'saleDate' | 'reason' | 'method';

export const ACTION_FIELDS: Partial<Record<string, ActionField[]>> = {
  CONTACTED: ['method'],
  CONSULTATION_SCHEDULED: ['consultationAt'],
  PROPERTY_LISTED: ['listingId'],
  SOLD_REPORTED: ['salePrice', 'saleDate'],
  DISPUTED: ['reason'],
};

/** Steps a professional records; admin-only and system steps are never offered as buttons. */
export const AGENT_ACTIONS = new Set([
  'ACCEPTED', 'DECLINED', 'CONTACTED', 'CONSULTATION_SCHEDULED', 'CONSULTATION_COMPLETED', 'LISTING_AGREEMENT_SIGNED',
  'PROPERTY_LISTED', 'UNDER_OFFER', 'SOLD_REPORTED', 'LOST', 'DISPUTED',
]);

export type ActionValues = Partial<Record<ActionField, string>>;

export function validateAction(action: string, values: ActionValues, now: Date): { field: ActionField; key: string; fallback: string } | null {
  for (const field of ACTION_FIELDS[action] ?? []) {
    const v = (values[field] ?? '').trim();
    if (field === 'method') continue; // optional
    if (!v) return { field, key: 'v2.opportunities.errors.required', fallback: 'This is required' };
    if (field === 'salePrice' && !/^\d{1,12}([.,]\d{1,2})?$/.test(v)) return { field, key: 'v2.opportunities.errors.price', fallback: 'Enter the price in euros, e.g. 150000' };
    if ((field === 'saleDate' || field === 'consultationAt') && Number.isNaN(Date.parse(v))) return { field, key: 'v2.opportunities.errors.date', fallback: 'Enter a valid date' };
    if (field === 'saleDate' && Date.parse(v) > now.getTime()) return { field, key: 'v2.opportunities.errors.future', fallback: 'The sale date cannot be in the future' };
    if (field === 'listingId' && !/^[a-f0-9]{24}$/i.test(v)) return { field, key: 'v2.opportunities.errors.listing', fallback: 'Enter the listing ID from your listing page' };
  }
  return null;
}

export function toPayload(values: ActionValues): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(values)) if (v && v.trim()) out[k] = k === 'salePrice' ? v.trim().replace(',', '.') : v.trim();
  return out;
}

const FORWARD = ['ACCEPTED', 'CONTACTED', 'CONSULTATION_SCHEDULED', 'CONSULTATION_COMPLETED', 'LISTING_AGREEMENT_SIGNED', 'PROPERTY_LISTED', 'UNDER_OFFER', 'SOLD_REPORTED'];

/**
 * Which steps to show as buttons: the next step forward (and Decline beside Accept),
 * everything else tucked under "More steps" so the card stays readable.
 */
export function splitActions(actions: readonly string[]): { primary: string | null; secondary: string[]; more: string[] } {
  const primary = FORWARD.find((a) => actions.includes(a)) ?? null;
  const secondary = primary === 'ACCEPTED' && actions.includes('DECLINED') ? ['DECLINED'] : [];
  const more = actions.filter((a) => a !== primary && !secondary.includes(a));
  return { primary, secondary, more };
}
