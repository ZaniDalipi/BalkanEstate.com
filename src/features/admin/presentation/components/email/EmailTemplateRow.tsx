import React from 'react';
import { useTranslation } from 'react-i18next';
import { PencilIcon, EyeIcon, PaperAirplaneIcon, ArrowPathIcon, CheckCircleIcon, XCircleIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { EmailConfig } from '../../hooks/useEmailManager';
import { fromCategoryLabels } from './emailCategoryStyles';
import type { EmailRowActions } from './emailRowActions';

/** One email template: its name, state, key, sender, subject and actions. */
const EmailTemplateRow: React.FC<EmailRowActions & { email: EmailConfig }> = ({ email, handlePreview, previewMutation, handleOpenTestModal, handleOpenEdit, handleToggleStatus, toggleMutation, handleReset, resetMutation }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div
      className="p-4 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {email.headerEmoji ? (
              <span className="text-xl">{email.headerEmoji}</span>
            ) : (
              <SoftIcon name="envelope" className="w-6 h-6 flex-shrink-0" />
            )}
            <h3 className="font-medium text-gray-900">{email.name}</h3>
            {email.isActive ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                <CheckCircleIcon className="w-3 h-3 mr-1" />
                {t('admin:emailManager.active')}
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700">
                <XCircleIcon className="w-3 h-3 mr-1" />
                {t('admin:emailManager.inactive')}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">{email.description}</p>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
            <span>{t('admin:ui.emailManager.key', 'Key:')} <code className="bg-gray-100 px-1 rounded">{email.key}</code></span>
            <span>{t('admin:ui.emailManager.from', 'From:')} {fromCategoryLabels[email.fromCategory]}</span>
            <span>{t('admin:ui.emailManager.subject', 'Subject:')} {email.subject.substring(0, 50)}...</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => handlePreview(email)}
            disabled={previewMutation.isPending}
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title={t('admin:ui.emailManager.preview', 'Preview')}
          >
            <EyeIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleOpenTestModal(email)}
            className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
            title={t('admin:ui.emailManager.sendTest', 'Send Test')}
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleOpenEdit(email)}
            className="p-2 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
            title={t('admin:ui.emailManager.edit', 'Edit')}
          >
            <PencilIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleToggleStatus(email)}
            disabled={toggleMutation.isPending}
            className={`p-2 rounded-lg transition-colors ${
              email.isActive
                ? 'text-gray-500 hover:text-red-600 hover:bg-red-50'
                : 'text-gray-500 hover:text-green-600 hover:bg-green-50'
            }`}
            title={email.isActive ? t('admin:ui.emailManager.disable', 'Disable') : t('admin:ui.emailManager.enable', 'Enable')}
          >
            {email.isActive ? (
              <XCircleIcon className="w-5 h-5" />
            ) : (
              <CheckCircleIcon className="w-5 h-5" />
            )}
          </button>
          <button
            onClick={() => handleReset(email)}
            disabled={resetMutation.isPending}
            className="p-2 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
            title={t('admin:ui.emailManager.resetToDefault', 'Reset to Default')}
          >
            <ArrowPathIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailTemplateRow;
