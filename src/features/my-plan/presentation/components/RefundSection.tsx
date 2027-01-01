import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { paths } from '@/src/app/router/paths';
import { Button } from '@/src/shared/components/ui/Button';
import { CONTACT_CONFIG } from '@/src/shared/config/contact';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { refundEmailLink } from '../../domain/refundEmail';
import type { NoRefund } from '../../domain/refundOffer';
import { usePlanDate } from '../hooks/usePlanDate';
import { useRefund } from '../hooks/useRefund';
import LoadFailed from './LoadFailed';
import Shimmer from './Shimmer';

const REASONS: Record<NoRefund, string> = {
  nothing_paid: 'You paid nothing for this plan, so there is no refund.',
  too_late: 'The time for a refund ended on {{date}}.',
  not_first_purchase: 'A refund is only for the first plan you buy, so this one has none.',
  refunded_before: 'You already had a refund. Everybody can have one.',
};

/** In the window that cancels a plan: what the refund policy gives back, and asking for it. */
const RefundSection: React.FC<{ userId: string }> = ({ userId }) => {
  const { t, i18n } = useTranslation(['myPlan']);
  const { offer, hasFailed, retry, ask, isAsking, couldNotAsk } = useRefund(userId);
  const formatDate = usePlanDate();
  const [note, setNote] = useState('');
  const field = useId();
  if (hasFailed) return <div className="mb-4"><LoadFailed onRetry={retry} /></div>;
  if (!offer) return <div data-testid="refund-loading" aria-busy="true" className="mb-4"><Shimmer className="h-28 w-full" /></div>;

  const date = formatDate(offer.until ?? null);
  const amount = new Intl.NumberFormat(toIntlLocale(i18n?.language), { style: 'currency', currency: offer.currency }).format(offer.amount);
  const canAsk = offer.possible && !offer.requestedAt;
  const text = offer.requestedAt
    ? t('myPlan:refund.asked', { date: formatDate(offer.requestedAt), amount, defaultValue: 'You asked for {{amount}} back on {{date}}. We answer by email. Your plan ends when we send the money.' })
    : offer.possible
      ? t('myPlan:refund.possible', { amount, date, defaultValue: 'You can get {{amount}} back until {{date}}. We send it to the account you paid from, and your plan ends then.' })
      : t(`myPlan:refund.no.${offer.reason ?? 'nothing_paid'}`, { date, defaultValue: REASONS[offer.reason ?? 'nothing_paid'] });

  return (
    <section aria-label={t('myPlan:refund.title', 'Refund')} className={`mb-4 rounded-xl border p-4 text-sm animate-fade-in motion-reduce:animate-none ${offer.possible ? 'border-green-200 bg-green-50 text-green-900' : 'border-neutral-200 bg-neutral-50 text-neutral-700'}`}>
      <h4 className="font-semibold">{t('myPlan:refund.title', 'Refund')}</h4>
      <p className="mt-1" role={offer.requestedAt ? 'status' : undefined}>{text}</p>
      {canAsk && (
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor={field} className="mb-1 block font-medium">{t('myPlan:refund.note', 'Why? (optional)')}</label>
            <textarea id={field} rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} disabled={isAsking} className="w-full rounded-lg border border-green-300 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-green-600 sm:text-sm" />
          </div>
          {couldNotAsk && <p role="alert" className="text-red-700">{t('myPlan:refund.failed', 'This could not be sent. Try again in a moment.')}</p>}
          <Button type="button" fullWidth isLoading={isAsking} className="sm:min-h-[44px]" onClick={() => ask(note.trim())}>{t('myPlan:refund.ask', 'Ask for my money back')}</Button>
          <a href={refundEmailLink(CONTACT_CONFIG.email.refunds, offer, note)} className="flex min-h-[44px] items-center justify-center text-center font-medium [overflow-wrap:anywhere] underline">
            {t('myPlan:refund.email', { address: CONTACT_CONFIG.email.refunds, defaultValue: 'Or email us: {{address}}' })}
          </a>
        </div>
      )}
      <a href={paths.refund()} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center font-medium underline">{t('myPlan:refund.policy', 'Read the refund policy')}</a>
    </section>
  );
};

export default RefundSection;
