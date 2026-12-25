import React from 'react';
import { useTranslation } from 'react-i18next';
import type { JoinCodeType } from '../../../domain/joinCode';

interface Props {
  codeType: JoinCodeType;
  isSubmitting: boolean;
  hasProSubscription: boolean;
  onTypeChange: (type: JoinCodeType) => void;
}

/** Agent coupon or invitation code; the invitation needs Pro. */
export const CodeTypeToggle: React.FC<Props> = ({ codeType, isSubmitting, hasProSubscription, onTypeChange }) => {
  const { t } = useTranslation(['modals', 'common']);
  return (
    <div className="flex rounded-lg bg-gray-100 p-1 mb-4 sm:mb-6">
      <button
        type="button"
        onClick={() => onTypeChange('coupon')}
        className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-medium rounded-md transition-all duration-200 ${
              codeType === 'coupon'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
        disabled={isSubmitting}
      >
        <span className="hidden sm:inline">{t('invitationCode.agentCoupon')}</span>
        <span className="sm:hidden">{t('invitationCode.couponShort')}</span>
      </button>
      <button
        type="button"
        onClick={() => hasProSubscription && onTypeChange('invitation')}
        className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-medium rounded-md transition-all duration-200 ${
              !hasProSubscription
                ? 'text-gray-400 cursor-not-allowed'
                : codeType === 'invitation'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
            }`}
        disabled={isSubmitting || !hasProSubscription}
        title={!hasProSubscription ? t('agencies:ui.invitationCodeModal.proSubscriptionRequiredToUse', 'Pro subscription required to use invitation codes') : undefined}
      >
        <span className="hidden sm:inline">{t('invitationCode.invitationCode')}</span>
        <span className="sm:hidden">{t('invitationCode.inviteShort')}</span>
      </button>
    </div>
  );
};
