import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { VillaApprovalStatus } from '../../data/listingApprovalApi';
import { useVillaApprovals } from '../hooks/useVillaApprovals';
import VillaApprovalRow from './villa-approvals/VillaApprovalRow';

const TABS: { id: VillaApprovalStatus; labelKey: string; fallback: string }[] = [
  { id: 'pending', labelKey: 'admin:villas.pending', fallback: 'Pending' },
  { id: 'approved', labelKey: 'admin:villas.approved', fallback: 'Approved' },
  { id: 'rejected', labelKey: 'admin:villas.rejected', fallback: 'Rejected' },
];

/** Curating the Luxury Villas tab: pending, approved and rejected villas, approve or reject each. */
const VillaApprovals: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { tab, setTab, villas, total, hasMore, loading, processingId, error, handleApprove, handleReject } = useVillaApprovals();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-bold text-gray-900">{t('admin:villas.title', 'Luxury Villa Approvals')}</h2>
      </div>
      <p className="text-sm text-gray-500 -mt-2">
        {t('admin:villas.subtitle', 'Curate the Luxury Villas tab — only approved villas appear publicly.')}
      </p>

      {/* Status tabs */}
      <div className="flex gap-2">
        {TABS.map(tb => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              tab === tb.id ? 'bg-[#E8B820] text-[#141009]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {t(tb.labelKey, tb.fallback)}
            {tab === tb.id && total > 0 && <span className="ml-1.5 opacity-70">{total}</span>}
          </button>
        ))}
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

      {loading ? (
        <div className="py-12 text-center text-gray-400">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E8B820] mx-auto" />
        </div>
      ) : villas.length === 0 ? (
        <div className="py-12 text-center text-gray-400 flex flex-col items-center gap-2">
          <SoftIcon name="clock" className="w-10 h-10" />
          <p>{t('admin:villas.empty', 'No villas here.')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {villas.map(v => (
            <VillaApprovalRow
              key={v._id}
              v={v}
              tab={tab}
              processingId={processingId}
              handleApprove={handleApprove}
              handleReject={handleReject}
            />
          ))}
          {hasMore && (
            <p className="text-xs text-gray-400 text-center pt-1">
              {t('admin:villas.showingFirst', 'Showing the first {{shown}} of {{total}} villas.', {
                shown: villas.length,
                total,
              })}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default VillaApprovals;
