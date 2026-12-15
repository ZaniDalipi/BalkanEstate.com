import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminSection } from './useAdminSection';
import type { MarketRow } from './adminTypes';
import { SHIMMER } from '../styles';

const Flag: React.FC<{ on: boolean }> = ({ on }) => (
  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${on ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{on ? 'on' : 'off'}</span>
);

/**
 * Effective switches per market. Read-only here: billing needs a legal approval
 * reference and the global env switch, set through the API by an operator.
 */
export const MarketsTab: React.FC = () => {
  const { t } = useTranslation('valuation');
  const q = useAdminSection<MarketRow[]>('markets');
  if (q.isLoading) return <div className={`h-48 ${SHIMMER}`} />;
  if (!q.data) return <p role="alert" className="text-sm text-red-700">{t('v2.admin.loadError', 'Could not load this section.')}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-900/5">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-neutral-500">
          <tr>
            <th className="p-3">{t('v2.admin.market', 'Market')}</th><th className="p-3">{t('v2.admin.flagValuation', 'Valuation V2')}</th>
            <th className="p-3">{t('v2.admin.flagMatching', 'Agent matching')}</th><th className="p-3">{t('v2.admin.flagReferrals', 'Consultations')}</th>
            <th className="p-3">{t('v2.admin.flagBilling', 'Billing')}</th><th className="p-3">{t('v2.admin.legal', 'Legal approval')}</th>
          </tr>
        </thead>
        <tbody>
          {q.data.map((m) => (
            <tr key={m.countryCode} className="border-t border-slate-100">
              <td className="p-3 font-semibold">{m.countryCode}</td>
              <td className="p-3"><Flag on={m.effective.valuationV2} /></td>
              <td className="p-3"><Flag on={m.effective.agentMatching} /></td>
              <td className="p-3"><Flag on={m.effective.sellerReferrals} /></td>
              <td className="p-3"><Flag on={m.effective.referralBilling} /></td>
              <td className="p-3 text-xs text-neutral-600">{m.stored?.legalApprovalRef ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
