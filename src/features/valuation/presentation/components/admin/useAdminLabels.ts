import { useTranslation } from 'react-i18next';
import { STATUS_TEXT } from '../result/StatusBadge';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';

const QUALITY: Record<string, string> = { strong: 'Strong', moderate: 'Moderate', limited: 'Limited', insufficient: 'Insufficient' };
const VERDICT: Record<string, string> = { too_low: 'Too low', about_right: 'About right', too_high: 'Too high', unsure: 'Not sure' };
const PARTICIPANT: Record<string, string> = { pending: 'Waiting for approval', approved: 'Approved', suspended: 'Suspended', opted_out: 'Left the programme' };
const METHOD: Record<string, string> = {
  notarial_deed: 'Notarial deed', cadastre_record: 'Cadastre record', sale_contract: 'Sale contract', bank_statement: 'Bank statement', other_document: 'Other document',
};

/** Human labels for the codes the admin endpoints return. */
export function useAdminLabels() {
  const { t, i18n } = useTranslation('valuation');
  const locale = toIntlLocale(i18n.language);
  const region = (() => { try { return new Intl.DisplayNames([locale], { type: 'region' }); } catch { return null; } })();
  return {
    country: (code: string) => region?.of(code) ?? code,
    status: (s: string) => t(`v2.status.${s}`, STATUS_TEXT[s as keyof typeof STATUS_TEXT] ?? s),
    quality: (q: string) => t(`v2.quality.${q}`, QUALITY[q] ?? q),
    verdict: (v: string) => t(`v2.feedback.${v}`, VERDICT[v] ?? v),
    participant: (s: string) => t(`v2.admin.participantStatus.${s}`, PARTICIPANT[s] ?? s),
    method: (m: string) => t(`v2.admin.methods.${m}`, METHOD[m] ?? m),
    money: (minor: number, currency = 'EUR') => new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(minor / 100),
    date: (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso)),
  };
}
