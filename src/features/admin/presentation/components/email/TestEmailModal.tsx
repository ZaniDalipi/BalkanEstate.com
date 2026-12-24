import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { PaperAirplaneIcon, XMarkIcon } from '@/src/shared/icons';
import { EmailConfig } from '../../hooks/useEmailConfigData';

// ============================================================================
// Test Email Modal
// ============================================================================

export interface TestEmailModalProps {
  selectedEmail: EmailConfig;
  testEmail: string;
  setTestEmail: (v: string) => void;
  onSend: () => void;
  onClose: () => void;
  isSending: boolean;
}

export const TestEmailModal: React.FC<TestEmailModalProps> = ({
  selectedEmail,
  testEmail,
  setTestEmail,
  onSend,
  onClose,
  isSending,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-md max-w-md w-full">
        <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{t('admin:emailManager.sendTestEmail')}</h2>
            <p className="text-sm text-gray-500">{selectedEmail.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:emailManager.recipientEmail')}
            </label>
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder={t('admin:ui.emailManagerForm.enterEmailAddress', 'Enter email address')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <p className="text-sm text-gray-500">
            {t('admin:emailManager.testEmailDesc')}
          </p>
        </div>

        <div className="border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            {t('common:cancel')}
          </button>
          <button
            onClick={onSend}
            disabled={isSending || !testEmail}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
          >
            {isSending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {t('admin:emailManager.sending')}
              </>
            ) : (
              <>
                <PaperAirplaneIcon className="w-4 h-4" />
                {t('admin:emailManager.sendTest')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
