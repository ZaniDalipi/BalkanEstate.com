import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgentCoupon, AgentCoupons } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const ROW_STYLE: Record<AgentCoupon['status'], string> = {
  used: 'bg-slate-50 border-slate-200',
  expired: 'bg-red-50 border-red-200 opacity-60',
  available: 'bg-white border-emerald-200',
};
const BADGE_STYLE: Record<AgentCoupon['status'], string> = {
  available: 'bg-emerald-100 text-emerald-700',
  used: 'bg-slate-100 text-slate-500',
  expired: 'bg-red-100 text-red-600',
};

/** The agency's registration codes (an agent joins with one), with the seats filled. */
const AgencyAgentCodesCard: React.FC<{ codes: AgentCoupons; onCopy: (code: string) => void }> = ({ codes, onCopy }) => {
  const t = useAgencyT();
  const total = codes.total ?? 0;
  return (
    <div className="p-5 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl">
      <div className="flex items-center gap-3 mb-4">
        <SoftIcon name="ticket" className="w-9 h-9 flex-shrink-0" />
        <div>
          <h4 className="font-semibold text-slate-900">{t('coupons.agentCodesTitle', 'Agent Registration Codes')}</h4>
          <p className="text-xs text-slate-500">
            <span className="text-emerald-600 font-medium">{codes.available} {t('coupons.available', 'available')}</span>
            {' · '}
            <span className="text-slate-500">{codes.used} {t('coupons.used', 'used')}</span>
            {total > 0 && <> · <span className="text-slate-400">{total} {t('coupons.total', 'total')}</span></>}
            {codes.expired > 0 && <> · <span className="text-red-400">{codes.expired} {t('coupons.expired', 'expired')}</span></>}
          </p>
        </div>
      </div>
      {total > 0 && (
        <div className="mb-4">
          <div className="h-2 bg-emerald-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all" style={{ width: `${Math.min(100, (codes.used / total) * 100)}%` }} />
          </div>
          <p className="text-xs text-slate-400 mt-1 text-right">{t('coupons.seatsFilled', '{{used}} of {{total}} seats filled', { used: codes.used, total })}</p>
        </div>
      )}
      <div className="space-y-2">
        {codes.coupons.map(coupon => (
          <div key={coupon.code} className={`flex items-center justify-between p-3 rounded-lg border ${ROW_STYLE[coupon.status] ?? ROW_STYLE.available}`}>
            <div className="flex items-center gap-3">
              <code className={`font-mono text-sm font-bold tracking-widest ${coupon.status === 'used' ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{coupon.code}</code>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${BADGE_STYLE[coupon.status] ?? BADGE_STYLE.expired}`}>{coupon.status}</span>
            </div>
            <div className="flex items-center gap-3">
              {coupon.status === 'used' ? (
                <span className="text-xs text-slate-500">
                  {t('messages.usedBy', 'Used by')} <strong className="text-slate-700">{coupon.usedBy?.name ?? t('messages.unknown', 'Unknown')}</strong>
                </span>
              ) : coupon.status === 'available' ? (
                <button onClick={() => onCopy(coupon.code)} className="text-xs px-3 py-1 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors font-medium">
                  {t('invitationCode.copy', 'Copy')}
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AgencyAgentCodesCard;
