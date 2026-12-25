import React from 'react';
import { useTranslation } from 'react-i18next';
import { type JoinCodeStatus, type JoinCodeType, joinCodeMaxLength } from '../../../domain/joinCode';

interface Props {
  code: string;
  codeType: JoinCodeType;
  error: string;
  validationMessage: string | null;
  validationStatus: JoinCodeStatus;
  isSubmitting: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

/** The code input with its format hint. */
export const JoinCodeField: React.FC<Props> = ({ code, codeType, error, validationMessage, validationStatus, isSubmitting, onChange }) => {
  const { t } = useTranslation(['modals', 'common']);
  return (
    <div>
      <label htmlFor="codeInput" className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
        {codeType === 'invitation' ? t('invitationCode.invitationCodeLabel') : t('invitationCode.agentRegistrationCode')}
      </label>
      <input
        type="text"
        id="codeInput"
        value={code}
        onChange={onChange}
        placeholder={codeType === 'invitation' ? t('agencies:ui.invitationCodeModal.agyXxxxxxXxxxxx', 'AGY-XXXXXX-XXXXXX') : t('agencies:ui.invitationCodeModal.xxxXxxxxxxx', 'XXX-XXXXXXXX')}
        className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent font-mono text-base sm:text-lg tracking-wider uppercase transition-colors ${
                error ? 'border-red-300 bg-red-50' :
                validationStatus === 'valid' ? 'border-green-300 bg-green-50' :
                'border-gray-300'
              }`}
        disabled={isSubmitting}
        maxLength={joinCodeMaxLength(codeType)}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
      />

      {/* Validation/Format hint - Mobile responsive */}
      <div className="mt-1.5 sm:mt-2 min-h-[20px]">
        {validationMessage ? (
          <p className={`text-xs sm:text-sm ${
                  validationStatus === 'valid' ? 'text-green-600' :
                  validationStatus === 'typing' ? 'text-gray-500' :
                  'text-amber-600'
                }`}>
            {validationMessage}
          </p>
        ) : (
          <p className="text-xs text-gray-500">
            {codeType === 'invitation'
              ? t('agencies:ui.invitationCodeModal.formatAgyXxxxxxXxxxxx', 'Format: AGY-XXXXXX-XXXXXX')
              : t('agencies:ui.invitationCodeModal.formatAbcXxxxxxxx', 'Format: ABC-XXXXXXXX')}
          </p>
        )}
      </div>
    </div>
  );
};
