import React from 'react';
import { useTranslation } from 'react-i18next';

/** No plan and not featured: what featuring gives, and the upgrade button. */
export const FeatureYourAgencyCard: React.FC<{ startingPrice: number | null; onUpgrade?: () => void }> = ({ startingPrice, onUpgrade }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
      <div className="bg-blue-50 rounded-xl shadow-md p-6 border-2 border-dashed border-purple-300">
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-neutral-800 mb-2">
            {t('agencies:featured.subscription.featureYourAgency', 'Feature Your Agency')}
          </h3>
          <p className="text-sm text-neutral-600 mb-4">
            {t('agencies:featured.subscription.getVisibility', 'Get more visibility with a featured listing. Your agency will appear at the top of search results and in the featured agencies carousel.')}
          </p>
          <button
            onClick={onUpgrade}
            className="px-6 py-2 bg-primary text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-300"
          >
            {startingPrice ? t('agencies:featured.subscription.getFeaturedFrom', 'Get Featured from €{{price}}/week', { price: startingPrice }) : t('agencies:featured.subscription.getFeaturedNow', 'Get Featured Now')}
          </button>
        </div>
      </div>
    </div>
  );
};
