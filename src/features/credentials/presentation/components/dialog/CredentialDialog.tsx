import React, { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, PlusIcon, XMarkIcon } from '@/constants';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import type { CredentialEditor } from '../../hooks/useCredentialEditor';
import CredentialForm from './CredentialForm';

/** The add/edit credential dialog: a sheet on phones, a centred card elsewhere; Esc, the backdrop and Cancel close it unless saving. */
const CredentialDialog: React.FC<{ editor: CredentialEditor }> = ({ editor }) => {
  const { t } = useTranslation(['agents', 'account', 'common']);
  const panelRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const editing = !!editor.editingId;
  useEscapeLayer(panelRef, editor.close);

  // The page behind doesn't scroll while the dialog is open.
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-end sm:items-center justify-center sm:p-4" onClick={editor.close}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-white flex flex-col w-full rounded-t-3xl max-h-[92dvh] min-h-[40dvh] sm:rounded-2xl sm:max-w-lg sm:max-h-[90vh] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 sm:hidden flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>
        <div className="flex items-start justify-between px-5 pt-4 pb-3 border-b border-gray-100 flex-shrink-0">
          <div>
            <h3 id={titleId} className="text-base font-bold text-gray-900">
              {editing ? t('profilePage.credentials.editCredential', 'Edit Credential') : t('profilePage.credentials.addCredential', 'Add New Credential')}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {editing ? t('profilePage.credentials.editSubtitle', 'Update your credential details below') : t('profilePage.credentials.addSubtitle', 'Fill in the details for your new credential')}
            </p>
          </div>
          <button
            type="button"
            onClick={editor.close}
            disabled={editor.isSubmitting}
            aria-label={t('common:close', 'Close')}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-40 ml-3 flex-shrink-0"
          >
            <XMarkIcon className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <CredentialForm ref={formRef} editor={editor} />

        <div className="flex gap-3 px-5 py-4 border-t border-gray-100 bg-white rounded-b-3xl sm:rounded-b-2xl flex-shrink-0">
          <button
            type="button"
            onClick={editor.close}
            disabled={editor.isSubmitting}
            className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm disabled:opacity-40"
          >
            {t('account:ui.credentialsSection.cancel', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={() => formRef.current?.requestSubmit()}
            disabled={editor.isSubmitting || !editor.form.title.trim() || !editor.form.issuer.trim()}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed text-sm flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
          >
            {editor.isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{editing ? 'Saving...' : 'Adding...'}</span>
              </>
            ) : editing ? (
              <>
                <CheckCircleIcon className="w-4 h-4" />
                <span>{t('account:ui.credentialsSection.saveChanges', 'Save Changes')}</span>
              </>
            ) : (
              <>
                <PlusIcon className="w-4 h-4" />
                <span>{t('account:ui.credentialsSection.addCredential', 'Add Credential')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CredentialDialog;
