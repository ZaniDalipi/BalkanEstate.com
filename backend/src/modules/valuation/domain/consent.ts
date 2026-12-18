/**
 * Seller consent. Every permission is an explicit `true` the seller ticked;
 * nothing defaults on. Consultation consent and marketing consent are separate.
 */

export const CONSENT_VERSION = 'seller-consultation-2026-12';
export const SELLING_TIMEFRAMES = ['curious', 'considering', 'within-12-months', 'within-6-months', 'within-3-months', 'ready', 'professional-valuation'] as const;
export type SellingTimeframe = (typeof SELLING_TIMEFRAMES)[number];
export const CONTACT_METHODS = ['email', 'phone', 'whatsapp', 'viber'] as const;
export const CONTACT_TIMES = ['morning', 'afternoon', 'evening', 'any'] as const;

export interface ConsentInput {
  shareProperty: unknown;
  shareContact: unknown;
  shareExactAddress: unknown;
  marketing: unknown;
  version: unknown;
}

export interface ConsentRecord {
  shareProperty: true;
  shareContact: true;
  shareExactAddress: boolean;
  marketing: boolean;
  version: string;
  givenAt: string;
}

export type ConsentResult = { ok: true; value: ConsentRecord } | { ok: false; field: string; error: string };

export function validateConsent(input: ConsentInput, now: Date): ConsentResult {
  if (input.shareProperty !== true) return { ok: false, field: 'shareProperty', error: 'Permission to share property information is required' };
  if (input.shareContact !== true) return { ok: false, field: 'shareContact', error: 'Permission to share contact information is required' };
  if (input.version !== CONSENT_VERSION) return { ok: false, field: 'version', error: 'Consent text has changed; please review it again' };
  return {
    ok: true,
    value: {
      shareProperty: true, shareContact: true,
      shareExactAddress: input.shareExactAddress === true,
      marketing: input.marketing === true,
      version: CONSENT_VERSION, givenAt: now.toISOString(),
    },
  };
}
