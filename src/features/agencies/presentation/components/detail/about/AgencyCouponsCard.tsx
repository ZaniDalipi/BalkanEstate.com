import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { useNotification } from '@/src/shared/hooks/useNotification';
import type { PromotionCoupons } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import PromotionCouponRow from './PromotionCouponRow';

const Count: React.FC<{ value: number; label: string; color: string }> = ({ value, label, color }) => (
  <div className="bg-white rounded-lg p-3 border border-violet-100 text-center">
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
    <p className="text-xs text-slate-500 mt-0.5">{label}</p>
  </div>
);

/** The agency's monthly listing-promotion coupons: counts, this month's usage, and the codes. */
const AgencyCouponsCard: React.FC<{ coupons: PromotionCoupons }> = ({ coupons }) => {
  const t = useAgencyT();
  const { success } = useNotification();
  const used = coupons.used ?? 0;
  const copy = (code: string) => {
    navigator.clipboard.writeText(code);
    success(t('coupons.codeCopied', 'Code copied!'), '');
  };

  return (
    <div className="mt-6">
      <div className="p-5 bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-200 rounded-xl">
        <div className="flex items-center gap-3 mb-4">
          <SoftIcon name="tag" className="w-9 h-9 flex-shrink-0" />
          <div>
            <h4 className="font-semibold text-slate-900">{t('coupons.promotionTitle', 'Promotion Coupons')}</h4>
            <p className="text-xs text-slate-500">{t('coupons.promotionSubtitle', 'Monthly listing promotion allocation')}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Count value={coupons.monthly ?? 0} label={t('coupons.monthly', 'Monthly')} color="text-violet-600" />
          <Count value={coupons.available ?? 0} label={t('coupons.available', 'Available')} color="text-emerald-600" />
          <Count value={used} label={t('coupons.used', 'Used')} color="text-slate-600" />
        </div>
        {coupons.monthly > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>{t('coupons.usedThisMonth', 'Used this month')}</span>
              <span>{used} / {coupons.monthly}</span>
            </div>
            <div className="h-2 bg-violet-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-purple-600 rounded-full transition-all"
                style={{ width: `${Math.min(100, (used / coupons.monthly) * 100)}%` }}
              />
            </div>
          </div>
        )}
        {coupons.codes && coupons.codes.length > 0 && (
          <div className="mt-4 space-y-2">
            <h5 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">{t('coupons.yourCodes', 'Your Coupon Codes')}</h5>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {coupons.codes.map((coupon, idx) => <PromotionCouponRow key={idx} coupon={coupon} onCopy={copy} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgencyCouponsCard;
