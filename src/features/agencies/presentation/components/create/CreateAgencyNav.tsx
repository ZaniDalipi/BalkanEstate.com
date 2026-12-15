import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { ArrowLeftIcon, ArrowRightIcon } from '@/constants';
import type { CreateAgencyForm } from '../../hooks/create/useCreateAgencyForm';

/** Back, Next, and on the last step Create (Enterprise active) or Continue to payment. */
const CreateAgencyNav: React.FC<{ form: CreateAgencyForm }> = ({ form }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { currentStep, totalSteps, canSkipPayment, handlePrevStep, handleNextStep, agencyEligibility } = form;
  return (
    <div className="flex gap-4 mt-8">
      {currentStep > 1 && (
        <button
          type="button"
          onClick={handlePrevStep}
          className="flex-1 py-3.5 px-6 border-2 border-neutral-300 text-neutral-700 rounded-xl font-bold hover:bg-neutral-50 hover:border-neutral-400 transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeftIcon className="w-5 h-5" />
          {t('common:back', 'Back')}
        </button>
      )}

      {currentStep < totalSteps ? (
        <button
          type="button"
          onClick={handleNextStep}
          disabled={!agencyEligibility.allowed}
          className="flex-1 py-3.5 px-6 bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white rounded-xl font-bold hover:from-amber-600 hover:via-amber-700 hover:to-orange-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {t('common:next', 'Next')}
          <ArrowRightIcon className="w-5 h-5" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={!agencyEligibility.allowed}
          className="flex-1 py-3.5 px-6 bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white rounded-xl font-bold hover:from-amber-600 hover:via-amber-700 hover:to-orange-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {canSkipPayment ? (
            <>
              <SoftIcon name="building" className="w-6 h-6 flex-shrink-0" />
              {t('create.createAgency', 'Create Agency')}
            </>
          ) : (
            <>
              {t('create.continueToPayment', 'Continue to Payment')}
              <ArrowRightIcon className="w-5 h-5" />
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default CreateAgencyNav;
