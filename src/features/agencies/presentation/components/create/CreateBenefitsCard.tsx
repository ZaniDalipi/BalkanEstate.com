import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** What an agency gets on the platform. */
const CreateBenefitsCard: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  return (
    <div className="bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 border-2 border-amber-200 rounded-2xl p-6 sm:p-8">
      <h3 className="text-lg font-bold text-amber-900 mb-4 flex items-center gap-2">
        <SoftIcon name="check" className="w-7 h-7 flex-shrink-0" />
        {t('create.benefits.title', "What You'll Get")}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          t('create.benefits.dedicatedPage', 'Dedicated agency page on platform'),
          t('create.benefits.displayAgents', 'Display all agents & properties'),
          t('create.benefits.featured', 'Featured in homepage ads'),
          t('create.benefits.contactInfo', 'Full contact info displayed'),
          t('create.benefits.invitationCode', 'Unique invitation code for agents'),
          t('create.benefits.support', 'Priority customer support'),
        ].map((benefit, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm text-amber-800">{benefit}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CreateBenefitsCard;
