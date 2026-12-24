import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { EmailConfig } from '../../hooks/useEmailConfigData';

// ============================================================================
// Edit Email Modal
// ============================================================================

export interface EditEmailModalProps {
  selectedEmail: EmailConfig;
  editForm: Partial<EmailConfig>;
  setEditForm: React.Dispatch<React.SetStateAction<Partial<EmailConfig>>>;
  onSave: () => void;
  onClose: () => void;
  isSaving: boolean;
}

export const EditEmailModal: React.FC<EditEmailModalProps> = ({
  selectedEmail,
  editForm,
  setEditForm,
  onSave,
  onClose,
  isSaving,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-md max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{t('admin:emailManager.editEmailTemplate')}</h2>
            <p className="text-sm text-gray-500">{selectedEmail.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:emailManager.subjectLine')}
            </label>
            <input
              type="text"
              value={editForm.subject || ''}
              onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              {t('admin:ui.emailManagerForm.variables', 'Variables:')} {selectedEmail.variables.map((v) => `{{${v.name}}}`).join(', ')}
            </p>
          </div>

          {/* Preheader */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:emailManager.preheaderText')}
            </label>
            <input
              type="text"
              value={editForm.preheaderText || ''}
              onChange={(e) => setEditForm({ ...editForm, preheaderText: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={t('admin:ui.emailManagerForm.previewTextShownInEmail', 'Preview text shown in email clients')}
            />
          </div>

          {/* Header */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:emailManager.headerTitle')}
              </label>
              <input
                type="text"
                value={editForm.headerTitle || ''}
                onChange={(e) => setEditForm({ ...editForm, headerTitle: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:emailManager.headerEmoji')}
              </label>
              <input
                type="text"
                value={editForm.headerEmoji || ''}
                onChange={(e) => setEditForm({ ...editForm, headerEmoji: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:emailManager.headerSubtitle')}
              </label>
              <input
                type="text"
                value={editForm.headerSubtitle || ''}
                onChange={(e) => setEditForm({ ...editForm, headerSubtitle: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Header Image URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:ui.emailManagerForm.headerImageUrlOptionalReplaces', 'Header Image URL (optional, replaces emoji)')}
            </label>
            <input
              type="text"
              value={editForm.headerImageUrl || ''}
              onChange={(e) => setEditForm({ ...editForm, headerImageUrl: e.target.value })}
              placeholder="https://... (leave empty to use emoji)"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {editForm.headerImageUrl && (
              <div className="mt-2 bg-gray-100 rounded-lg p-3 inline-block">
                <img src={editForm.headerImageUrl} alt={t('admin:ui.emailManagerForm.header', 'Header')} className="max-h-12 max-w-40" />
              </div>
            )}
          </div>

          {/* Body Template */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:emailManager.bodyTemplate')}
            </label>
            <textarea
              value={editForm.bodyTemplate || ''}
              onChange={(e) => setEditForm({ ...editForm, bodyTemplate: e.target.value })}
              rows={12}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
            />
          </div>

          {/* CTA Button */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="ctaEnabled"
                checked={editForm.ctaEnabled || false}
                onChange={(e) => setEditForm({ ...editForm, ctaEnabled: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="ctaEnabled" className="text-sm font-medium text-gray-700">
                {t('admin:emailManager.enableCta')}
              </label>
            </div>

            {editForm.ctaEnabled && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin:emailManager.buttonText')}
                  </label>
                  <input
                    type="text"
                    value={editForm.ctaText || ''}
                    onChange={(e) => setEditForm({ ...editForm, ctaText: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin:emailManager.buttonUrl')}
                  </label>
                  <input
                    type="text"
                    value={editForm.ctaUrl || ''}
                    onChange={(e) => setEditForm({ ...editForm, ctaUrl: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="showUnsubscribe"
                checked={editForm.showUnsubscribe || false}
                onChange={(e) => setEditForm({ ...editForm, showUnsubscribe: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="showUnsubscribe" className="text-sm font-medium text-gray-700">
                {t('admin:emailManager.showUnsubscribe')}
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:emailManager.footerReasonText')}
              </label>
              <input
                type="text"
                value={editForm.footerReason || ''}
                onChange={(e) => setEditForm({ ...editForm, footerReason: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={t('admin:ui.emailManagerForm.eGYouReceivedThis', 'e.g., You received this because...')}
              />
            </div>
          </div>

          {/* Available Variables */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-700 mb-2">{t('admin:emailManager.availableVariables')}</h4>
            <div className="flex flex-wrap gap-2">
              {selectedEmail.variables.map((v) => (
                <span
                  key={v.name}
                  className="px-2 py-1 bg-white border border-gray-200 rounded text-xs font-mono"
                  title={`${v.description} (e.g., ${v.example})`}
                >
                  {`{{${v.name}}}`}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            {t('common:cancel')}
          </button>
          <button
            onClick={onSave}
            disabled={isSaving}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {t('common:saving')}
              </>
            ) : (
              t('common:saveChanges')
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
