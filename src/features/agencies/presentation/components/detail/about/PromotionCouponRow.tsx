import React from 'react';
import type { PromotionCouponCode } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import CopyGlyph from './CopyGlyph';

const TIER: Record<string, { label: string; color: string }> = {
  highlight: { label: 'Highlight', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  premium: { label: 'Premium', color: 'bg-purple-100 text-purple-700 border-purple-200' },
};
const FEATURED = { label: 'Featured', color: 'bg-blue-100 text-blue-700 border-blue-200' };
const STATUS_COLOR = { available: 'bg-emerald-100 text-emerald-700', used: 'bg-slate-100 text-slate-500', expired: 'bg-red-100 text-red-500' };

/** One promotion code: its tier, the code (copyable while available), who used it and its status. */
const PromotionCouponRow: React.FC<{ coupon: PromotionCouponCode; onCopy: (code: string) => void }> = ({ coupon, onCopy }) => {
  const t = useAgencyT();
  const tier = TIER[coupon.tier] ?? FEATURED;
  const used = coupon.status === 'used';
  const statusLabel = coupon.status === 'available'
    ? t('coupons.available', 'Available')
    : used ? t('coupons.used', 'Used') : t('coupons.expired', 'Expired');

  return (
    <div className={`flex items-center justify-between p-2.5 bg-white rounded-lg border ${used ? 'border-slate-200 opacity-60' : 'border-violet-100'}`}>
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md border ${tier.color}`}>{tier.label}</span>
        <code className={`text-xs font-mono font-semibold ${used ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{coupon.code}</code>
        {coupon.status === 'available' && (
          <button onClick={() => onCopy(coupon.code)} className="p-1 text-slate-400 hover:text-violet-600 transition-colors" title={t('coupons.copyCode', 'Copy code')}>
            <CopyGlyph />
          </button>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {coupon.usedBy && <span className="text-[10px] text-slate-400 hidden sm:inline">{coupon.usedBy.name}</span>}
        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${STATUS_COLOR[coupon.status] ?? STATUS_COLOR.expired}`}>{statusLabel}</span>
      </div>
    </div>
  );
};

export default PromotionCouponRow;
