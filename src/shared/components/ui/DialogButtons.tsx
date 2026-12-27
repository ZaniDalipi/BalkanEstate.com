import React from 'react';
import { useTranslation } from 'react-i18next';
import CircleSpinner from './CircleSpinner';

interface Props {
  /** Leave it out where there is nothing to close. */
  onCancel?: () => void;
  onSave?: (event: React.MouseEvent) => void;
  /** The form this submits, instead of `onSave`. */
  form?: string;
  saveLabel: string;
  saving: boolean;
  /** On the button while it saves, instead of "Saving...". */
  savingLabel?: string;
  /** Why the last try failed. */
  problem?: string;
}

/** Cancel and save at the bottom of a dialog, with the reason when saving did not work. */
const DialogButtons: React.FC<Props> = ({ onCancel, onSave, form, saveLabel, saving, savingLabel, problem }) => {
  const { t } = useTranslation(['common']);
  return (
    <>
      {problem && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{problem}</p>}
      <div className="flex gap-3">
        {onCancel && <button type="button" onClick={onCancel} disabled={saving} className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50">
          {t('common:cancel', 'Cancel')}
        </button>}
        <button type={form ? 'submit' : 'button'} form={form} onClick={onSave} disabled={saving} className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60">
          {saving && <CircleSpinner size="xs" tone="onPrimary" />}
          {saving ? savingLabel ?? t('common:saving', 'Saving...') : saveLabel}
        </button>
      </div>
    </>
  );
};

export default DialogButtons;
