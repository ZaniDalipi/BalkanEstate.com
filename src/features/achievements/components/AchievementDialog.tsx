import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import DmyDateField from '@/src/features/open-houses/components/DmyDateField';
import FormField from '@/src/features/open-houses/components/FormField';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import { focusFirstMistake } from '@/src/shared/utils/focusFirstMistake';
import { SoftIcon } from '@/src/shared/illustrations';
import { documentAddress } from '../api/achievementApi';
import { useAchievementForm } from '../hooks/useAchievementForm';
import { ACHIEVEMENT_TYPES, type Achievement, type AchievementInput, type AchievementOwner } from '../types';
import { earliestExpiry } from '../utils/achievementForm';
import { TYPE_LOOK } from '../utils/typeLook';
import CertificateField from './CertificateField';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { useChangedSinceOpen } from '@/src/shared/hooks/useChangedSinceOpen';

interface Props {
  owner: AchievementOwner;
  /** The one to change; without it, a new one. */
  achievement?: Achievement;
  onSave: (input: AchievementInput, file?: File) => Promise<unknown>;
  onClose: () => void;
}

/** Adding an achievement, or changing one. */
const AchievementDialog: React.FC<Props> = ({ owner, achievement, onSave, onClose }) => {
  const { t } = useTranslation(['common']);
  const formId = useId();
  const element = useRef<HTMLFormElement>(null);
  const { form, change, file, keepsFile, preparing, chooseFile, removeFile, errors, problem, saving, submit } = useAchievementForm(achievement, onSave, onClose);
  const { changed } = useChangedSinceOpen({ form, file: file?.name, keepsFile });
  const { requestClose, question } = useAskBeforeClosing(changed, onClose);
  const storedAt = achievement && keepsFile ? documentAddress(owner, { ...achievement, documentUrl: undefined }) : undefined;

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    // A dialog's events also reach the form behind it
    event.stopPropagation();
    void submit();
    // Once the reasons are shown: to the first of them
    requestAnimationFrame(() => focusFirstMistake(element.current));
  };

  return (
    <DialogFrame above busy={saving} onClose={requestClose}
      title={achievement ? t('common:achievements.editTitle', 'Edit Achievement') : t('common:achievements.addTitle', 'Add Achievement')}
      footer={<DialogButtons onCancel={requestClose} form={formId} saving={saving} problem={problem} saveLabel={achievement ? t('common:saveChanges', 'Save Changes') : t('common:achievements.addButton', 'Add Achievement')} />}>
      <form ref={element} id={formId} onSubmit={send} noValidate className="space-y-4">
        <fieldset disabled={saving}>
          <legend className="mb-1 text-sm font-medium text-neutral-700">{t('common:achievements.form.type', 'Type')}</legend>
          <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-3">
            {ACHIEVEMENT_TYPES.map((type) => (
              <button key={type} type="button" aria-pressed={form.type === type} onClick={() => change({ type })}
                className={`flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-2 p-2 transition-colors ${form.type === type ? 'border-amber-400 bg-amber-50' : 'border-neutral-200 hover:border-neutral-300'}`}>
                <SoftIcon name={TYPE_LOOK[type].icon} className="h-7 w-7" />
                <span className={`w-full break-words text-center text-xs leading-tight font-medium ${form.type === type ? 'text-amber-800' : 'text-neutral-600'}`}>{t(`common:achievements.types.${type}`, type)}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <FormField label={`${t('common:achievements.form.title', 'Title')} *`} value={form.title} onChange={(e) => change({ title: e.target.value })} error={errors.title}
          placeholder={t('common:achievements.form.titlePlaceholder', 'e.g., Top Producer Award 2024')} maxLength={120} disabled={saving} />
        <FormField label={`${t('common:achievements.form.organization', 'Issuing Organization')} *`} value={form.issuingOrganization} onChange={(e) => change({ issuingOrganization: e.target.value })} error={errors.issuingOrganization}
          placeholder={t('common:achievements.form.organizationPlaceholder', 'e.g., National Association of Realtors')} maxLength={160} disabled={saving} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DmyDateField label={`${t('common:achievements.form.dateReceived', 'Date Received')} *`} value={form.dateReceived} onChange={(dateReceived) => change({ dateReceived })} error={errors.dateReceived} max={new Date()} />
          <DmyDateField label={t('common:achievements.form.expiryDate', 'Expiry Date')} value={form.expiryDate} onChange={(expiryDate) => change({ expiryDate })} error={errors.expiryDate} min={earliestExpiry(form)} />
        </div>
        <CertificateField file={file} storedAt={storedAt} preparing={preparing} error={errors.file} onChoose={(chosen) => void chooseFile(chosen)} onRemove={removeFile} />
        {!file && !storedAt && (
          <FormField label={t('common:achievements.document.link', 'Or a link to it')} value={form.documentUrl} onChange={(e) => change({ documentUrl: e.target.value })} error={errors.documentUrl} type="url" inputMode="url" placeholder="https://" disabled={saving} />
        )}
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-neutral-700">{t('common:achievements.form.description', 'Description')}</span>
          <textarea value={form.description} onChange={(e) => change({ description: e.target.value })} rows={3} maxLength={1000} disabled={saving}
            placeholder={t('common:achievements.form.descriptionPlaceholder', 'Brief description of this achievement...')}
            className="w-full resize-y rounded-lg border border-neutral-300 px-3 py-2 text-base text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </label>
      </form>
      {question}
    </DialogFrame>
  );
};

export default AchievementDialog;
