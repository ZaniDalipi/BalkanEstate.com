import React from 'react';
import { useTranslation } from 'react-i18next';
import type { JoinCodeType } from '../../../domain/joinCode';

interface Props {
  code: string;
  codeType: JoinCodeType;
  isSubmitting: boolean;
  onCancel: () => void;
}

/** Cancel, and redeem or request (a spinner while checking). */
export const JoinCodeActions: React.FC<Props> = ({ code, codeType, isSubmitting, onCancel }) => {
  const { t } = useTranslation(['modals', 'common']);
  return (
    <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="w-full sm:flex-1 px-4 sm:px-6 py-2.5 sm:py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
        disabled={isSubmitting}
      >
        {t('common:cancel')}
      </button>
      <button
        type="submit"
        className="w-full sm:flex-1 px-4 sm:px-6 py-2.5 sm:py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        disabled={isSubmitting || !code.trim()}
      >
        {isSubmitting ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>{t('invitationCode.verifying')}</span>
          </>
        ) : (
          <span>{codeType === 'invitation' ? t('invitationCode.submitRequest') : t('invitationCode.redeemCoupon')}</span>
        )}
      </button>
    </div>
  );
};
