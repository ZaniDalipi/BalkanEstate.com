import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** What the chosen plan includes. */
export const FeaturesIncluded: React.FC<{ features: string[] }> = ({ features }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="bg-gray-50 rounded-lg p-4 mb-6">
      <h4 className="font-semibold text-neutral-800 mb-3">
        {t('agencies:featuredDialog.whatsIncluded', "What's Included:")}
      </h4>
      <ul className="space-y-2">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center gap-2 text-sm text-neutral-700">
            <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
