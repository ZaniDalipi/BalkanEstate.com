import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PromotionPlan } from '../../../data/promotionPlanAdminApi';
import PlanSpecialOfferFields from './PlanSpecialOfferFields';
import PlanColorPresets from './PlanColorPresets';

/** How the plan shows: badge, order, switches, the special offer and the colours. */
const PlanDisplaySettings: React.FC<{ plan: PromotionPlan; onChange: (plan: PromotionPlan) => void; onApplyPreset: (preset: 'purple' | 'cyan' | 'amber' | 'gray' | 'slate') => void }> = ({ plan, onChange, onApplyPreset }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="bg-blue-50 border border-purple-200 rounded-xl p-4">
      <h4 className="font-semibold text-purple-900 mb-3 flex items-center gap-2">
        {t('admin:promotionPlans.displaySettings', 'Display Settings')}
      </h4>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('admin:promotionPlans.badge', 'Badge Text')}</label>
          <input
            type="text"
            value={plan.badge || ''}
            onChange={(e) => onChange({ ...plan, badge: e.target.value })}
            placeholder={t('admin:ui.promotionPlansManagerForm.eGPopular', 'e.g., Popular')}
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('admin:promotionPlans.visibility', 'Visibility Multiplier')}</label>
          <input
            type="text"
            value={plan.visibilityMultiplier || ''}
            onChange={(e) => onChange({ ...plan, visibilityMultiplier: e.target.value })}
            placeholder="e.g., 2x"
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={plan.highlighted}
            onChange={(e) => onChange({ ...plan, highlighted: e.target.checked })}
            className="w-4 h-4 text-purple-600 rounded"
          />
          <span className="text-sm font-medium text-gray-700">{t('admin:promotionPlans.highlighted', 'Highlighted')}</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={plan.isVisible}
            onChange={(e) => onChange({ ...plan, isVisible: e.target.checked })}
            className="w-4 h-4 text-purple-600 rounded"
          />
          <span className="text-sm font-medium text-gray-700">{t('admin:promotionPlans.visible', 'Visible')}</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={plan.isActive}
            onChange={(e) => onChange({ ...plan, isActive: e.target.checked })}
            className="w-4 h-4 text-purple-600 rounded"
          />
          <span className="text-sm font-medium text-gray-700">{t('admin:common.active', 'Active')}</span>
        </label>
      </div>


      {plan.isSpecialOffer && <PlanSpecialOfferFields plan={plan} onChange={onChange} />}

      <PlanColorPresets onApplyPreset={onApplyPreset} />
    </div>
  );
};

export default PlanDisplaySettings;
