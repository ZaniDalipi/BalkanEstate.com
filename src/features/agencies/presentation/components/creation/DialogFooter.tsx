import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';

const SECONDARY = 'px-4 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm disabled:opacity-40';

/** Back (or Cancel on the first step), and Next (or, on the last step, create / pay). */
const DialogFooter: React.FC<{ dialog: AgencyCreationDialog }> = ({ dialog }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { step, isLastStep, isCreating, canSkipPayment, agencyEligibility, handleBack, handleNext, handleSubmit, requestClose } = dialog;

  return (
    <div className="flex gap-3 px-5 py-4 border-t border-gray-100 bg-white flex-shrink-0">
      {step > 1 ? (
        <button type="button" onClick={handleBack} disabled={isCreating} className={`flex items-center gap-1.5 ${SECONDARY}`}>
          <ChevronLeft className="w-4 h-4" />
          {t('common:back', 'Back')}
        </button>
      ) : (
        <button type="button" onClick={requestClose} disabled={isCreating} className={`flex-1 ${SECONDARY}`}>
          {t('common:cancel', 'Cancel')}
        </button>
      )}

      {isLastStep ? (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isCreating || !agencyEligibility.allowed}
          className="flex-1 px-4 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm shadow-sm"
        >
          {isCreating ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {t('agents:agencyCreation.buttons.creating', 'Creating Agency…')}
            </>
          ) : canSkipPayment ? (
            <>
              <SoftIcon name="building" className="w-5 h-5 flex-shrink-0" />
              {t('agents:agencyCreation.buttons.create', 'Create Agency')}
            </>
          ) : (
            t('agents:agencyCreation.buttons.continueToPayment', 'Continue to Payment →')
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleNext}
          disabled={isCreating}
          className="flex-1 flex items-center justify-center gap-1.5 px-4 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors text-sm shadow-sm disabled:opacity-40"
        >
          {t('common:next', 'Next')}
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default DialogFooter;
