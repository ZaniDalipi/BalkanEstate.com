import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { dialogStepKey } from '../../../domain/agencyDialogForm';
import { DIALOG_STEPS } from './dialogOptions';

/** The progress bar (done green, current blue) and, on wider screens, the step names. */
const DialogProgress: React.FC<{ step: number }> = ({ step }) => {
  const { t } = useTranslation(['agents']);
  return (
    <>
      <div className="flex flex-shrink-0 px-5 pt-4 pb-2 gap-1.5">
        {DIALOG_STEPS.map(s => (
          <div
            key={s.id}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              s.id < step ? 'bg-green-500' : s.id === step ? 'bg-blue-600' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>
      <div className="hidden sm:flex px-5 pb-3 gap-1.5">
        {DIALOG_STEPS.map(s => (
          <div key={s.id} className="flex-1 text-center">
            <span className={`text-[10px] font-semibold uppercase tracking-wide ${
              s.id === step ? 'text-blue-600' : s.id < step ? 'text-green-600' : 'text-gray-400'
            }`}>
              <SoftIcon name={s.icon} className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t(`agents:agencyCreation.steps.${dialogStepKey(s.label)}`, s.label)}
            </span>
          </div>
        ))}
      </div>
    </>
  );
};

export default DialogProgress;
