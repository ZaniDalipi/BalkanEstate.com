import React from 'react';
import { useTranslation } from 'react-i18next';
import { SpecIllustration } from '@/src/shared/illustrations';
import type { DistanceFact, FeatureFact } from '../../../../domain/listingFacts';

/** A yes/no feature: green when the listing has it, red (its scene faded) when not. */
export const FeatureTile: React.FC<{ fact: FeatureFact; available: boolean }> = ({ fact, available }) => {
  const { t } = useTranslation(['property', 'agents']);
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border transition-all duration-200 hover:shadow-md  cursor-default ${
        available ? 'bg-green-50 border-green-200 hover:bg-green-100' : 'bg-red-50 border-red-200 hover:bg-red-100'
      }`}
    >
      <SpecIllustration
        name={fact.scene}
        className={`w-14 h-12 flex-shrink-0 ${available ? '' : 'grayscale opacity-40'}`}
      />
      <div>
        <span className="font-medium text-neutral-800">{t(fact.labelKey)}</span>
        <span className={`block text-xs ${available ? 'text-green-700' : 'text-red-700'}`}>
          {available ? t(fact.yesKey) : t('details.no')}
        </span>
      </div>
    </div>
  );
};

/** A distance, to one decimal of a km. */
export const DistanceTile: React.FC<{ fact: DistanceFact; km: number }> = ({ fact, km }) => {
  const { t } = useTranslation(['property', 'agents']);
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 border border-blue-200 transition-all duration-200 hover:shadow-md  hover:bg-blue-100 cursor-default">
      <SpecIllustration name={fact.scene} className="w-14 h-12 flex-shrink-0" />
      <div>
        <span className="font-medium text-neutral-800">{t(fact.labelKey)}</span>
        <span className="block text-sm text-blue-700 font-semibold">
          {km.toFixed(1)} km
        </span>
      </div>
    </div>
  );
};
