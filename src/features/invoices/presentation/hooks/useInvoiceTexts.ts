import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { readApiError, statusTextKey } from '@/src/features/developments/utils/apiError';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import type { Problem } from '../../domain/fields';
import type { InvoiceStatus, NoRefund } from '../../domain/invoice';

const PROBLEMS: Record<Problem, string> = {
  required: 'Fill this in.',
  email: 'Enter an email address, like ana@example.com.',
  iban: 'This IBAN is not right. Check every digit.',
  swift: 'A SWIFT code has 8 or 11 letters and digits.',
  amount: 'Enter an amount, like 25 or 25.50.',
  tooMuch: 'This amount is too high.',
  percent: 'Enter a number from 0 to 30.',
  days: 'Enter a whole number of days within the limit.',
  date: 'Choose a day in the last year, not in the future.',
  short: 'Write a few words.',
  tooLong: 'This text is too long.',
  refused: 'Check this field.',
};
const REFUSALS: Record<string, string> = {
  SELLER_MISSING: 'Enter your company and bank details first. They are printed on every invoice.',
  INVOICE_STATE: 'This invoice has changed in the meantime. Close this window and look at the list again.',
  OUTSIDE_POLICY: 'The refund policy does not cover this payment. Tick the box to refund it anyway.',
  PLAN_IS_STARTING: 'The customer is starting this plan right now. Try again in a minute.',
  CODE_ENDED: 'This code does not work any more. Make a new one.',
  INVALID_FIELD: 'Something in the form is not right. Check the marked field.',
};
const OTHER = 'This did not work. Check your connection and try again.';
const STATUS: Record<InvoiceStatus, string> = { open: 'Waiting for payment', paid: 'Paid', refunded: 'Refunded', cancelled: 'Cancelled' };
const NO_REFUND: Record<NoRefund, string> = {
  nothing_paid: 'Nothing was paid for this plan.',
  too_late: 'The time for a refund is over: 7 days for a monthly plan, 30 days for a yearly one.',
  not_first_purchase: 'Only the first plan somebody buys can be refunded.',
  refunded_before: 'This customer already had a refund. Everybody can have one.',
};

/** The words, dates and amounts of the invoice pages in the reader's language. */
export function useInvoiceTexts() {
  const { t, i18n } = useTranslation(['admin']);
  const locale = toIntlLocale(i18n?.language);
  const refusal = useCallback((error: unknown): string => {
    const { code } = readApiError(error);
    return code && REFUSALS[code] ? t(`admin:invoices.refusals.${code}`, REFUSALS[code]) : t('admin:invoices.refusals.other', OTHER);
  }, [t]);
  const loadProblem = (error: unknown): string => {
    const { status, network } = readApiError(error);
    const cause = statusTextKey(status, network);
    if (cause === 'notFound') return t('admin:invoices.oldServer', 'The server does not know this page yet: it runs an older version. Restart or update the server, then try again.');
    if (cause === 'forbidden') return t('admin:invoices.notAllowed', 'This account may not see invoices. Sign in again with an account that may.');
    return t('admin:invoices.loadFailed', 'The server does not answer. Check your connection and that the server is running, then try again.');
  };
  return {
    t, refusal, loadProblem,
    problem: (problem?: Problem): string | undefined => problem && t(`admin:invoices.problems.${problem}`, PROBLEMS[problem]),
    status: (status: InvoiceStatus): string => t(`admin:invoices.status.${status}`, STATUS[status]),
    noRefund: (reason: NoRefund): string => t(`admin:invoices.noRefund.${reason}`, NO_REFUND[reason]),
    day: (iso: string): string => new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
    money: (amount: number, currency: string): string => new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount),
  };
}
