/** Invoices for plans paid by bank transfer, as the server sends them. */
export const INVOICE_STATUSES = ['open', 'paid', 'refunded', 'cancelled'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export type NoRefund = 'nothing_paid' | 'too_late' | 'not_first_purchase' | 'refunded_before';
/** Whether the email went out. The invoice or code exists in every case. */
export type Mailed = 'sent' | 'failed' | 'not_set_up' | 'not_asked';

export interface Invoice {
  id: string;
  number: string;
  status: InvoiceStatus;
  customer: { name: string; email: string; company?: string };
  planName: string;
  amount: number;
  currency: string;
  issuedAt: string;
  dueAt: string;
  paidOn?: string;
  code?: string;
  sentAt?: string;
  refund?: { number: string; at: string; amount: number; reason: string };
  /** Set once the customer started the plan with the code. */
  plan?: { startedAt: string; by?: string; refundRequestedAt?: string; refundNote?: string; refundPossible: boolean; refundUntil?: string; noRefund?: NoRefund };
}

export interface FreeCode {
  id: string;
  code: string;
  to?: { name: string; email: string };
  planName: string;
  validUntil: string;
  sentAt?: string;
  state: 'ready' | 'used' | 'ended';
}

export interface Page<T> { items: T[]; total: number; page: number; pageSize: number }
export interface InvoiceFilter { status?: InvoiceStatus; search: string; page: number }

export interface Seller {
  companyName: string; address: string; country: string; registrationNumber?: string; taxNumber?: string; email: string; phone?: string;
  bankName: string; accountHolder: string; iban: string; swift?: string; vatRate: number; footer?: string;
}

/** What to tell staff after a change: whether something was emailed, and what they can send themselves. */
export interface MailReport { mailed: Mailed; to: string; code?: string; pdf?: { invoice: Invoice; document: 'invoice' | 'credit-note' } }

/** Whether the refund policy covers somebody who asked on this day (YYYY-MM-DD). The day they asked counts, not the day of the answer. */
export const isRefundCovered = ({ plan }: Pick<Invoice, 'plan'>, askedOn: string): boolean => {
  if (!plan || plan.refundPossible) return true;
  return plan.noRefund === 'too_late' && !plan.refundRequestedAt && !!plan.refundUntil && !!askedOn && askedOn <= plan.refundUntil.slice(0, 10);
};

export const pagesOf = ({ total, pageSize }: Page<unknown>): number => Math.max(1, Math.ceil(total / pageSize));
export const isOverdue = ({ status, dueAt }: Pick<Invoice, 'status' | 'dueAt'>, now = new Date()): boolean => status === 'open' && new Date(dueAt) < now;
