import React from 'react';
import { useTranslation } from 'react-i18next';
import type { JoinCodeType } from '../../../domain/joinCode';

/** What the chosen kind of code does. */
export const CodeTypeInfo: React.FC<{ codeType: JoinCodeType }> = ({ codeType }) => {
  const { t } = useTranslation(['modals', 'common']);
  return (
    <div className={`p-3 sm:p-4 rounded-lg ${
            codeType === 'invitation'
              ? 'bg-blue-50 border border-blue-200'
              : 'bg-amber-50 border border-amber-200'
          }`}>
      <p className={`text-xs sm:text-sm ${
              codeType === 'invitation' ? 'text-blue-700' : 'text-amber-700'
            }`}>
        {codeType === 'invitation'
          ? t('invitationCode.invitationCodeInfo')
          : t('invitationCode.couponCodeInfo')}
      </p>
    </div>
  );
};
