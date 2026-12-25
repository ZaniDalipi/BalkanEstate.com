import React from 'react';
import { useTranslation } from 'react-i18next';

/** The dialog's banner: what featuring gives. */
export const FeaturedDialogHeader: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="bg-primary rounded-lg p-6 text-white mb-6">
      <div className="flex items-center gap-3 mb-3">
        <h3 className="text-2xl font-bold">{t('agencies:featuredDialog.getFeatured', 'Get Featured!')}</h3>
      </div>
      <p className="text-purple-100">
        {t('agencies:featuredDialog.boostVisibility', "Boost your agency's visibility and get more leads with a featured listing")}
      </p>
    </div>
  );
};
