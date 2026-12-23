import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PromotionTiersResponse } from '@/src/shared/types';
import type { PromotionDuration, PromotionTierType } from '../../../domain/promotionTypes';
import { extensionTierStyles } from './tierStyles';
import { UrgentBadgeOption } from './SelectorOptions';
import TierGrid from './TierGrid';

interface UrgentFocusSectionProps {
  inModal: boolean;
  tiersData: PromotionTiersResponse;
  alreadyHasUrgent: boolean;
  hasUrgentBadge: boolean;
  onUrgentChange: (checked: boolean) => void;
  wantsTierUpgrade: boolean;
  onUpgradeChange: (wants: boolean) => void;
  currentTier?: PromotionTierType;
  selectedTier: PromotionTierType | null;
  selectedDuration: PromotionDuration;
  onSelectTier: (tier: PromotionTierType) => void;
}

/** Urgent-badge mode: the badge, and optionally a better tier. */
const UrgentFocusSection: React.FC<UrgentFocusSectionProps> = (p) => {
  const { t } = useTranslation(['common']);
  return (
    <div className={p.inModal ? 'mb-5' : 'mb-8'}>
      {!p.alreadyHasUrgent && (
        <UrgentBadgeOption urgent={p.tiersData.urgentModifier} checked={p.hasUrgentBadge} onChange={p.onUrgentChange} large />
      )}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">{t('common:promotions.upgradeYourPlan')}</h3>
          <label className="flex items-center gap-2 cursor-pointer">
            <span className="text-sm text-gray-600">{t('common:promotions.showUpgradeOptions')}</span>
            <div className="relative">
              <input type="checkbox" checked={p.wantsTierUpgrade} onChange={(e) => p.onUpgradeChange(e.target.checked)} className="sr-only peer" />
              <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
            </div>
          </label>
        </div>
        {!p.wantsTierUpgrade ? (
          <p className="text-sm text-gray-500">
            {t('common:promotions.currentlyOnPlan', { plan: p.currentTier ? extensionTierStyles[p.currentTier].tierName : t('common:promotions.standard') })}
            {p.currentTier !== 'premium' && ` ${t('common:promotions.enableUpgradeOptions')}`}
          </p>
        ) : (
          <TierGrid
            className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4"
            tiersData={p.tiersData}
            selectedTier={p.selectedTier}
            selectedDuration={p.selectedDuration}
            onSelect={p.onSelectTier}
            compactFor={{ currentTier: p.currentTier }}
          />
        )}
      </div>
    </div>
  );
};

export default UrgentFocusSection;
