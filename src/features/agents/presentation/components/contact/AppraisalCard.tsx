import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  firstName: string;
  onRequestAppraisal: () => void;
}

/** Offers a free property appraisal by the agent. */
const AppraisalCard: React.FC<Props> = ({ firstName, onRequestAppraisal }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6 mb-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">{t('profilePage.appraisal.title')}</h3>
        <p className="text-gray-600 mb-4">
            {t('profilePage.appraisal.description', { name: firstName })}
        </p>
        <button
            onClick={onRequestAppraisal}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-md hover:shadow-lg"
        >
            {t('profilePage.appraisal.requestAppraisal')}
        </button>
        <div className="text-center text-sm text-gray-500 mt-3">
            <SoftIcon name="check" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
            {t('profilePage.appraisal.freeNoObligation')}
        </div>
    </div>
  );
};

export default AppraisalCard;
