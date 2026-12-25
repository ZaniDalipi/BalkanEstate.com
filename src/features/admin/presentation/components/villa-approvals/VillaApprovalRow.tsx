import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, XCircleIcon } from '@/src/shared/icons';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { VillaApprovalStatus } from '../../../data/listingApprovalApi';
import type { VillaRow } from '../../../domain/villaApproval';

interface Props {
  v: VillaRow;
  tab: VillaApprovalStatus;
  processingId: string | null;
  handleApprove: (id: string) => void;
  handleReject: (id: string) => void;
}

const sellerName = (s: VillaRow['sellerId']): string =>
  typeof s === 'object' && s ? (s.name || s.email || '—') : '—';

/** One villa: photo, title, place, price and seller, and the tab's actions. */
const VillaApprovalRow: React.FC<Props> = ({ v, tab, processingId, handleApprove, handleReject }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="flex gap-3 p-3 bg-white border border-gray-200 rounded-xl items-center">
      <div className="w-20 h-20 rounded-lg bg-neutral-100 flex-shrink-0 overflow-hidden">
        {v.imageUrl && (
          <img
            src={optimizeImageUrl(v.imageUrl, { width: 160, quality: 'auto', crop: 'fill' })}
            alt={v.title || 'Villa'} loading="lazy" className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate">{v.title || t('admin:villas.untitled', 'Untitled villa')}</p>
        <p className="text-sm text-gray-500 truncate">{v.city}{v.country ? `, ${v.country}` : ''}</p>
        <p className="text-sm mt-0.5">
          <span className="font-bold" style={{ color: '#B8860B' }}>
            {v.isNegotiable || !v.price ? t('admin:villas.negotiable', 'By negotiation') : `€${v.price.toLocaleString()}`}
          </span>
          <span className="text-gray-400"> · {sellerName(v.sellerId)}</span>
        </p>
        {v.villaApprovalReason && (
          <p className="text-xs text-red-500 mt-0.5 truncate">✕ {v.villaApprovalReason}</p>
        )}
      </div>
      {tab === 'pending' && (
        <div className="flex flex-col gap-2 flex-shrink-0">
          <button
            onClick={() => handleApprove(v._id)}
            disabled={processingId === v._id}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-50"
          >
            <CheckCircleIcon className="w-4 h-4" /> {t('admin:villas.approve', 'Approve')}
          </button>
          <button
            onClick={() => handleReject(v._id)}
            disabled={processingId === v._id}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-semibold hover:bg-red-200 disabled:opacity-50"
          >
            <XCircleIcon className="w-4 h-4" /> {t('admin:villas.reject', 'Reject')}
          </button>
        </div>
      )}
      {tab === 'rejected' && (
        <button
          onClick={() => handleApprove(v._id)}
          disabled={processingId === v._id}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-50 flex-shrink-0"
        >
          <CheckCircleIcon className="w-4 h-4" /> {t('admin:villas.approve', 'Approve')}
        </button>
      )}
      {tab === 'approved' && (
        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-semibold flex-shrink-0">
          <CheckCircleIcon className="w-4 h-4" /> {t('admin:villas.approved', 'Approved')}
        </span>
      )}
    </div>
  );
};

export default VillaApprovalRow;
