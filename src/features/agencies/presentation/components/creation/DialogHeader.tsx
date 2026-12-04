import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { SoftIcon } from '@/src/shared/illustrations';
import { dialogStepKey } from '../../../domain/agencyDialogForm';
import { DIALOG_STEPS } from './dialogOptions';

interface DialogHeaderProps {
  editing: boolean;
  step: number;
  isCreating: boolean;
  titleId: string;
  onClose: () => void;
}

/** The title ("create" or, with an earlier attempt, "edit"), the step, and close. */
const DialogHeader: React.FC<DialogHeaderProps> = ({ editing, step, isCreating, titleId, onClose }) => {
  const { t } = useTranslation(['agents', 'common']);
  const label = DIALOG_STEPS[step - 1].label;
  const total = DIALOG_STEPS.length;

  return (
    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <SoftIcon name="building" className="w-9 h-9 flex-shrink-0" />
        <div className="min-w-0">
          <h2 id={titleId} className="text-base font-bold text-gray-900 leading-tight">
            {editing ? t('agents:agencyCreation.header.edit', 'Edit Agency Details') : t('agents:agencyCreation.header.create', 'Create Your Agency')}
          </h2>
          <p className="text-xs text-gray-400">
            {t('agents:agencyCreation.header.stepIndicator', { step, total, label: t(`agents:agencyCreation.steps.${dialogStepKey(label)}`, label), defaultValue: `Step ${step} of ${total} — ${label}` })}
          </p>
        </div>
      </div>
      <button
        onClick={onClose}
        disabled={isCreating}
        className="p-2 hover:bg-gray-100 rounded-xl transition-colors ml-3 flex-shrink-0 disabled:opacity-40"
        aria-label={t('common:ui.agencyCreationModal.close', 'Close')}
      >
        <X className="w-5 h-5 text-gray-400" />
      </button>
    </div>
  );
};

export default DialogHeader;
