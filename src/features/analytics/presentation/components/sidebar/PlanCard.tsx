import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Which plan the user is on, with an upgrade button on the free one. */
const PlanCard: React.FC<{ isPremium: boolean; onUpgradeClick: () => void }> = ({ isPremium, onUpgradeClick }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div
      className={`rounded-xl p-4 ${
        isPremium
          ? 'bg-gradient-to-br from-purple-500 to-blue-600 text-white'
          : 'bg-white border border-neutral-200'
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        {isPremium ? (
          <SoftIcon name="star" className="h-6 w-6" />
        ) : (
          <SoftIcon name="lock" className="h-6 w-6" />
        )}
        <h3 className="font-bold text-sm">{isPremium ? t('analytics:premium.proActive') : t('analytics:premium.freePlan')}</h3>
      </div>
      <p className={`text-xs ${isPremium ? 'text-white/80' : 'text-neutral-500'}`}>
        {isPremium ? t('analytics:premium.premiumAccess') : t('analytics:premium.freeAccess')}
      </p>
      {!isPremium && (
        <button
          onClick={onUpgradeClick}
          className="mt-3 w-full px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
        >
          {t('analytics:premium.upgrade')}
        </button>
      )}
    </div>
  );
};

export default PlanCard;
