import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PromotionPlan } from '../../../data/promotionPlanAdminApi';

/** The prices: four durations for agency plans, the listing durations otherwise. */
const PlanPricingFields: React.FC<{ plan: PromotionPlan; onChange: (plan: PromotionPlan) => void }> = ({ plan, onChange }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
      <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
        <SoftIcon name="cash" className="w-6 h-6 flex-shrink-0" />
        {t('admin:promotionPlans.pricing', 'Pricing')}
        {plan.category === 'agency' && (
          <span className="px-2 py-0.5 bg-amber-200 text-amber-700 text-xs font-bold rounded-full ml-auto">
            {t('admin:promotionPlans.weekly', 'Weekly')}
            {t('admin:ui.promotionPlansManagerForm.durationBased', 'Duration-Based')}
          </span>
        )}
      </h4>
      {/* Agency plans have 4 duration options */}
      {plan.category === 'agency' ? (
        <div className="grid grid-cols-4 gap-3">
          <div>
            <label className="block text-sm text-gray-700 mb-1">{t('admin:ui.promotionPlansManagerForm.n7Days2', '7 Days')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={plan.pricing.duration7 || ''}
              onChange={(e) => onChange({
                ...plan,
                pricing: { ...plan.pricing, duration7: parseFloat(e.target.value) || 0 }
              })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="6.99"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">{t('admin:ui.promotionPlansManagerForm.n14Days2', '14 Days')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={plan.pricing.duration14 || ''}
              onChange={(e) => onChange({
                ...plan,
                pricing: { ...plan.pricing, duration14: parseFloat(e.target.value) || 0 }
              })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="11.99"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">{t('admin:ui.promotionPlansManagerForm.n28Days2', '28 Days')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={plan.pricing.duration28 || ''}
              onChange={(e) => onChange({
                ...plan,
                pricing: { ...plan.pricing, duration28: parseFloat(e.target.value) || 0 }
              })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="24.99"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">{t('admin:ui.promotionPlansManagerForm.n90Days2', '90 Days')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={plan.pricing.duration90 || ''}
              onChange={(e) => onChange({
                ...plan,
                pricing: { ...plan.pricing, duration90: parseFloat(e.target.value) || 0 }
              })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="49.99"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">7 {t('admin:common.days', 'Days')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={plan.pricing.duration7 || ''}
              onChange={(e) => onChange({
                ...plan,
                pricing: { ...plan.pricing, duration7: parseFloat(e.target.value) || 0 }
              })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">30 {t('admin:common.days', 'Days')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={plan.pricing.duration30 || ''}
              onChange={(e) => onChange({
                ...plan,
                pricing: { ...plan.pricing, duration30: parseFloat(e.target.value) || 0 }
              })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">90 {t('admin:common.days', 'Days')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={plan.pricing.duration90 || ''}
              onChange={(e) => onChange({
                ...plan,
                pricing: { ...plan.pricing, duration90: parseFloat(e.target.value) || 0 }
              })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="0"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanPricingFields;
