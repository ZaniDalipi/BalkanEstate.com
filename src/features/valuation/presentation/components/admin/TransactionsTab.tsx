import React from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { referralKeys } from '@/src/shared/query/queryKeys';
import { reviewTransaction } from '../../../data/referralApi';
import { useAdminSection } from './useAdminSection';
import type { TransactionRow } from './adminTypes';
import { SHIMMER } from '../styles';
import { TYPE_LABELS } from '../wizard/TypeStep';
import { useAdminLabels } from './useAdminLabels';

/** Contributed sales waiting for document review. The contributor can never verify their own. */
export const TransactionsTab: React.FC = () => {
  const { t } = useTranslation('valuation');
  const qc = useQueryClient();
  const l = useAdminLabels();
  const q = useAdminSection<TransactionRow[]>('transactions');
  const review = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'verified' | 'rejected' }) => reviewTransaction(id, decision, ''),
    onSuccess: () => void qc.invalidateQueries({ queryKey: referralKeys.admin('transactions') }),
  });
  if (q.isLoading) return <div className={`h-48 ${SHIMMER}`} />;
  if (!q.data) return <p role="alert" className="text-sm text-red-700">{t('v2.admin.loadError', 'Could not load this section.')}</p>;
  if (q.data.length === 0) return <p className="text-sm text-neutral-600">{t('v2.admin.noTransactions', 'No sales are waiting for review.')}</p>;
  return (
    <ul className="space-y-2">
      {q.data.map((x) => (
        <li key={x._id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 ring-1 ring-slate-900/5">
          <div className="text-sm">
            <p className="font-semibold tabular-nums">{l.money(x.salePriceMinor, x.currency)} · {x.areaSqm} m² · {t(`v2.types.${x.propertyType}`, TYPE_LABELS[x.propertyType as keyof typeof TYPE_LABELS] ?? x.propertyType)}</p>
            <p className="text-xs text-neutral-500">{l.country(x.countryCode)} · {l.date(x.transactionDate)} · {l.method(x.verificationMethod)} · {x.contributorUserId?.name ?? '—'}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={review.isPending} onClick={() => review.mutate({ id: x._id, decision: 'verified' })} className="min-h-[44px] rounded-xl bg-primary px-3 text-sm font-semibold text-white">{t('v2.admin.verify', 'Verify')}</button>
            <button type="button" disabled={review.isPending} onClick={() => review.mutate({ id: x._id, decision: 'rejected' })} className="min-h-[44px] rounded-xl px-3 text-sm font-semibold ring-1 ring-slate-900/10">{t('v2.admin.reject', 'Reject')}</button>
          </div>
        </li>
      ))}
      {review.isError && <li role="alert" className="text-sm text-red-700">{t('v2.admin.reviewError', 'Could not save the review (you cannot review your own contribution).')}</li>}
    </ul>
  );
};
