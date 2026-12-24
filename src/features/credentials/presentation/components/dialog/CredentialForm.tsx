import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon } from '@/src/shared/icons';
import type { CredentialEditor } from '../../hooks/useCredentialEditor';
import TypePicker from './TypePicker';
import FormField from './FormField';
import DateField from './DateField';
import DocumentField from './DocumentField';
import VisibilityToggle from './VisibilityToggle';

/** The fields of the add/edit dialog, with why the last save failed at the top. */
const CredentialForm = React.forwardRef<HTMLFormElement, { editor: CredentialEditor }>(({ editor }, ref) => {
  const { t } = useTranslation(['agents']);
  const { form, errors, change } = editor;
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void editor.submit();
  };
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="flex-1 overflow-y-auto p-5 space-y-5">
      {editor.submitError && (
        <div role="alert" className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{t('profilePage.credentials.failedToSave', 'Failed to save')}</p>
            <p className="text-xs text-red-600 mt-0.5">{editor.submitError}</p>
          </div>
        </div>
      )}
      <TypePicker value={form.type} onChange={(type) => change('type', type)} />
      <FormField
        label={t('profilePage.credentials.form.title', 'Title')}
        required
        value={form.title}
        onChange={(e) => change('title', e.target.value)}
        problem={errors.title}
        placeholder={t('profilePage.credentials.form.titlePlaceholder', 'e.g., Certified Real Estate Agent')}
      />
      <FormField
        label={t('profilePage.credentials.form.issuingOrganization', 'Issuing Organization')}
        required
        value={form.issuer}
        onChange={(e) => change('issuer', e.target.value)}
        problem={errors.issuer}
        placeholder={t('profilePage.credentials.form.issuerPlaceholder', 'e.g., National Association of Realtors')}
      />
      <FormField
        label={t('profilePage.credentials.form.certificateNumber', 'Certificate / License Number')}
        value={form.issueNumber}
        onChange={(e) => change('issueNumber', e.target.value)}
        className="font-mono"
        placeholder={t('profilePage.credentials.form.certificateNumberPlaceholder', 'e.g., REA-2024-12345')}
      />
      <div className="grid grid-cols-2 gap-3">
        <DateField label={t('profilePage.credentials.form.issueDate', 'Issue Date')} value={form.issueDate} onChange={(v) => change('issueDate', v)} problem={errors.issueDate} />
        <DateField label={t('profilePage.credentials.form.expiryDate', 'Expiry Date')} value={form.expiryDate} onChange={(v) => change('expiryDate', v)} problem={errors.expiryDate} />
      </div>
      <DocumentField file={editor.file} problem={errors.file} onSelect={editor.selectFile} onClear={editor.clearFile} />
      <VisibilityToggle isPublic={form.isPublic} onToggle={() => change('isPublic', !form.isPublic)} />
    </form>
  );
});
CredentialForm.displayName = 'CredentialForm';

export default CredentialForm;
