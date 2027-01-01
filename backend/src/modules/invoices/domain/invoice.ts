/**
 *   open ─► paid ─► refunded
 *     └───► cancelled
 */
export const INVOICE_STATUSES = ['open', 'paid', 'refunded', 'cancelled'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

/** Who writes the invoice, and the account the money goes to. Copied into every invoice: an old one never changes. */
export interface Seller {
  companyName: string;
  address: string;
  country: string;
  registrationNumber?: string;
  taxNumber?: string;
  email: string;
  phone?: string;
  bankName: string;
  accountHolder: string;
  iban: string;
  swift?: string;
  /** Percent; plan prices include it. 0 when no VAT is charged. */
  vatRate: number;
  /** For example why there is no VAT. */
  footer?: string;
}

export interface Customer {
  name: string;
  email: string;
  company?: string;
  address?: string;
  country?: string;
  taxNumber?: string;
}

/** What an amount that includes VAT is made of, in cents. */
export const splitVat = (grossMinor: number, vatRate: number): { netMinor: number; vatMinor: number } => {
  const netMinor = Math.round(grossMinor / (1 + vatRate / 100));
  return { netMinor, vatMinor: grossMinor - netMinor };
};

/** BE-2026-0001: every year starts again at 1. */
export const invoiceNumber = (year: number, position: number): string => `BE-${year}-${String(position).padStart(4, '0')}`;
/** The credit note that takes an invoice back. */
export const creditNoteNumber = (invoice: string): string => `${invoice}-C`;

export type DocumentKind = 'invoice' | 'credit-note';
