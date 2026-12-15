import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon, TicketIcon } from '@/constants';
import type { AgencyManagement } from '../../hooks/management/useAgencyManagement';
import CouponBenefits from './CouponBenefits';
import JoinErrorAlert from './JoinErrorAlert';
import JoinFormActions from './JoinFormActions';

/** Type the coupon an agency owner emailed: joins at once with Pro (agents only). */
const CouponJoinForm: React.FC<{ m: AgencyManagement; isAgent: boolean }> = ({ m, isAgent }) => {
  const { t } = useTranslation(['agencies', 'common']);
  const { coupon, loading } = m;
  return (
    <div className="space-y-4">
      {!isAgent && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div>
              <h5 className="font-semibold text-amber-800">{t('agencies:management.agentRegistrationRequired', 'Agent Registration Required')}</h5>
              <p className="text-sm text-amber-700 mt-1">
                {t('agencies:management.onlyAgentsCanRedeem', 'Only registered agents can redeem agency coupons. Please register as an agent first.')}
              </p>
            </div>
          </div>
        </div>
      )}

      <CouponBenefits />

      <div>
        <label htmlFor="agent-coupon-code" className="block text-sm font-medium text-gray-700 mb-2">
          {t('agencies:management.agentCouponCode', 'Agent Coupon Code')} <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="agent-coupon-code"
          value={coupon.code}
          onChange={e => { coupon.setCode(e.target.value.toUpperCase()); m.clearError(); }}
          disabled={loading || !isAgent}
          placeholder={t('agencies:management.agentCouponCodePlaceholder', 'e.g., ABC-XXXXXXXX')}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed font-mono text-sm uppercase"
        />
        <p className="text-xs text-gray-600 mt-1">
          {t('agencies:management.enterCouponFromEmail', 'Enter the coupon code you received from the agency owner via email')}
        </p>
      </div>

      <JoinErrorAlert error={m.error} />

      <JoinFormActions
        busy={loading}
        submitDisabled={loading || !coupon.code.trim() || !isAgent}
        onCancel={m.cancel}
        onSubmit={coupon.submit}
        submitClassName="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
            {t('agencies:coupon.redeeming', 'Redeeming...')}
          </>
        ) : (
          <>
            <TicketIcon className="w-4 h-4" />
            {t('agencies:management.redeemCoupon', 'Redeem Coupon')}
          </>
        )}
      </JoinFormActions>
    </div>
  );
};

export default CouponJoinForm;
