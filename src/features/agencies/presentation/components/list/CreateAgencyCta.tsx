import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** The invitation to create an agency, at the foot of the list. */
const CreateAgencyCta: React.FC<{ onCreate: () => void }> = ({ onCreate }) => {
  const { t } = useTranslation(['agents']);
  return (
  <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-white rounded-2xl sm:rounded-3xl border border-primary/20 sm:border-2 p-6 sm:p-8 md:p-12 mb-6 sm:mb-8">
    <div className="text-center">
      <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-white shadow-md ring-1 ring-primary/10 rounded-xl sm:rounded-full mb-4 sm:mb-6">
        <SoftIcon name="building" className="w-8 h-8 sm:w-10 sm:h-10" />
      </div>
      <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-neutral-900 mb-2 sm:mb-4">
        {t('agencies.readyToGrow')}
      </h3>
      <p className="text-neutral-600 mb-4 sm:mb-8 max-w-2xl mx-auto text-sm sm:text-base">
        {t('agencies.joinNetwork')}
      </p>
      <button
        onClick={onCreate}
        className="inline-flex items-center gap-2 sm:gap-3 bg-primary hover:bg-primary-dark text-white px-5 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-semibold transition-all active:scale-95 text-sm sm:text-base"
      >
        <SoftIcon name="sparkles" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
        {t('agencies.createAgencyToday')}
      </button>
    </div>
  </div>
  );
};

export default CreateAgencyCta;
