import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon } from '@/src/shared/icons';
import CopyIcon from '../CopyIcon';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** Agent subscription coupons: generate more, copy the available ones, see who redeemed which. */
const AgentCouponsBlock: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { agencyTeamData, copiedCode, handleCopyCode, generatingCoupons, handleGenerateCoupons } = m;
  return (
    <div className="mt-4 pt-4 border-t border-neutral-100">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-sm font-medium text-neutral-700">{t('management.agentCoupons', 'Agent Subscription Coupons')}</p>
          <p className="text-xs text-neutral-500">
            {t('management.agentCouponsAvailable', { available: agencyTeamData.agentCoupons.available, defaultValue: '{{available}} available' })} • {t('management.agentCouponsUsed', { used: agencyTeamData.agentCoupons.used, defaultValue: '{{used}} used' })}
          </p>
        </div>
        {agencyTeamData.agentCoupons.canGenerateMore && (
          <button
            onClick={handleGenerateCoupons}
            disabled={generatingCoupons}
            className="text-sm text-primary hover:text-primary-dark font-medium disabled:opacity-50"
          >
            {generatingCoupons ? t('management.generating', 'Generating...') : t('management.generateCoupons', '+ Generate Coupons')}
          </button>
        )}
      </div>

      {/* Available coupons list */}
      {agencyTeamData.agentCoupons.coupons.filter(c => c.status === 'available').length > 0 ? (
        <div className="space-y-2">
          {agencyTeamData.agentCoupons.coupons
            .filter(c => c.status === 'available')
            .map((coupon, idx) => (
              <div
                key={idx}
                className="bg-green-50 border border-green-200 rounded-lg px-2 sm:px-3 py-2"
              >
                {/* Mobile: stacked layout, Desktop: side by side */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0"></span>
                    <code className="text-xs sm:text-sm font-mono text-green-800 truncate">{coupon.code}</code>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-4 sm:pl-0">
                    <span className="text-xs text-green-600 whitespace-nowrap">
                      <span className="hidden sm:inline">{t('management.expiresLabel', 'Expires:')} </span>
                      {new Date(coupon.expiresAt).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => handleCopyCode(coupon.code)}
                      className="p-1.5 text-green-600 hover:text-green-700 hover:bg-green-100 rounded-md transition-colors flex-shrink-0"
                      title={t('management.copyCoupon', 'Copy coupon')}
                    >
                      {copiedCode === coupon.code ? (
                        <CheckCircleIcon className="w-4 h-4" />
                      ) : (
                        <CopyIcon className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="text-center py-4 bg-neutral-50 rounded-lg">
          <p className="text-sm text-neutral-500">{t('management.noCoupons', 'No available coupons')}</p>
          <p className="text-xs text-neutral-400 mt-1">
            {t('management.generateHint', 'Generate coupons to invite agents to your agency')}
          </p>
        </div>
      )}

      {/* Used coupons list */}
      {agencyTeamData.agentCoupons.coupons.filter(c => c.status === 'used').length > 0 && (
        <div className="mt-4 pt-4 border-t border-neutral-100">
          <p className="text-sm font-medium text-neutral-700 mb-2">{t('management.redeemedCoupons', 'Redeemed Coupons')}</p>
          <div className="space-y-2">
            {agencyTeamData.agentCoupons.coupons
              .filter(c => c.status === 'used')
              .map((coupon, idx) => (
                <div
                  key={idx}
                  className="bg-amber-50 border border-amber-200 rounded-lg px-2 sm:px-3 py-2"
                >
                  {/* Mobile: stacked layout, Desktop: side by side */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-wrap">
                      <span className="w-2 h-2 bg-amber-500 rounded-full flex-shrink-0"></span>
                      <code className="text-xs sm:text-sm font-mono text-amber-800">{coupon.code}</code>
                      <span className="px-1.5 py-0.5 text-[10px] sm:text-xs font-semibold bg-amber-200 text-amber-800 rounded">
                        {t('management.usedBadge', 'USED')}
                      </span>
                    </div>
                    <span className="text-xs text-amber-700 pl-3.5 sm:pl-0">
                      {coupon.usedAt ? new Date(coupon.usedAt).toLocaleDateString() : t('management.redeemed', 'Redeemed')}
                    </span>
                  </div>
                  {coupon.usedBy && (
                    <div className="mt-1.5 pl-3.5 sm:pl-4 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 text-xs text-amber-700">
                      <span className="font-medium truncate">{coupon.usedBy.name}</span>
                      <span className="hidden sm:inline text-amber-500">•</span>
                      <span className="truncate text-amber-600 sm:text-amber-700">{coupon.usedBy.email}</span>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentCouponsBlock;
