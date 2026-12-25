import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import { useJoinCodeForm } from './join-code/useJoinCodeForm';
import { CodeTypeToggle } from './join-code/CodeTypeToggle';
import { ProRequiredNotice } from './join-code/ProRequiredNotice';
import { JoinCodeField } from './join-code/JoinCodeField';
import { CodeTypeInfo } from './join-code/CodeTypeInfo';
import { JoinCodeActions } from './join-code/JoinCodeActions';

interface InvitationCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (code: string) => Promise<void>;
  agencyName: string;
  hasProSubscription?: boolean;
}

const InvitationCodeModal: React.FC<InvitationCodeModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  agencyName,
  hasProSubscription = true,
}) => {
  const { t } = useTranslation(['modals', 'common']);  const {
    code, codeType, isSubmitting, error, validationMessage, validationStatus,
    handleCodeChange, handleSubmit, handleClose, handleTypeChange,
  } = useJoinCodeForm({ isOpen, onClose, onSubmit });

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="md">
      <div className="pt-2 sm:pt-4">
        {/* Header - Mobile responsive */}
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1 sm:mb-2 pr-8">
          {t('invitationCode.joinTitle', { agencyName })}
        </h2>
        <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
          {t('invitationCode.joinDescription')}
        </p>

        {/* Code Type Toggle - Mobile responsive */}
        <CodeTypeToggle
          codeType={codeType}
          isSubmitting={isSubmitting}
          hasProSubscription={hasProSubscription}
          onTypeChange={handleTypeChange}
        />

        {/* Pro required notice for invitation codes */}
        {!hasProSubscription && (
          <ProRequiredNotice onClose={onClose} />
        )}

        {/* Content */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <JoinCodeField
            code={code}
            codeType={codeType}
            error={error}
            validationMessage={validationMessage}
            validationStatus={validationStatus}
            isSubmitting={isSubmitting}
            onChange={handleCodeChange}
          />

          {/* Info box based on code type - Mobile responsive */}
          <CodeTypeInfo codeType={codeType} />

          {/* Error display */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 animate-shake">
              <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Actions - Mobile responsive */}
          <JoinCodeActions code={code} codeType={codeType} isSubmitting={isSubmitting} onCancel={handleClose} />
        </form>
      </div>
    </Modal>
  );
};

export default InvitationCodeModal;
