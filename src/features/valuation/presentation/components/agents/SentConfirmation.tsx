import React from 'react';
import { useTranslation } from 'react-i18next';
import { useMySellerRequests, useWithdrawSellerRequest } from '../../hooks/useValuationV2';

/** After sending: who received it, and a way to take it back. */
export const SentConfirmation: React.FC<{ valuationId: string; names: string[] }> = ({ valuationId, names }) => {
  const { t } = useTranslation('valuation');
  const mine = useMySellerRequests(true);
  const withdraw = useWithdrawSellerRequest();
  const request = mine.data?.find((r) => r.valuationId === valuationId && r.status === 'open');
  return (
    <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200" role="status">
      <p className="text-sm font-semibold text-emerald-900">{t('v2.lead.sent', 'Your request was sent to {{names}}.', { names: names.join(', ') })}</p>
      <p className="mt-1 text-xs text-emerald-900/80">{t('v2.lead.sentNext', 'They will see your contact details only after accepting. Most reply within a few days.')}</p>
      {withdraw.isSuccess ? (
        <p className="mt-2 text-sm text-emerald-900">{t('v2.lead.withdrawn', 'Request withdrawn. Your contact details were removed from it.')}</p>
      ) : request && (
        <button type="button" disabled={withdraw.isPending} onClick={() => withdraw.mutate(request.id)}
          className="mt-2 min-h-[44px] text-sm font-semibold text-emerald-900 underline underline-offset-2 disabled:opacity-60">
          {t('v2.lead.withdraw', 'Withdraw my request')}
        </button>
      )}
      {withdraw.isError && <p role="alert" className="mt-1 text-xs text-red-700">{t('v2.lead.withdrawError', 'Could not withdraw. Please try again.')}</p>}
    </div>
  );
};
