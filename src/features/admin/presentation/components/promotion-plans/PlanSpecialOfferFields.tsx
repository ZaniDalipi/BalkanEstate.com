import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PromotionPlan } from '../../../data/promotionPlanAdminApi';

/** A special offer's settings, with a warning when it ends before it starts. */
const PlanSpecialOfferFields: React.FC<{ plan: PromotionPlan; onChange: (plan: PromotionPlan) => void }> = ({ plan, onChange }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="mt-4 bg-rose-50 border border-rose-200 rounded-xl p-4">
      <h4 className="font-semibold text-rose-900 mb-3 flex items-center gap-2">
        <SoftIcon name="flame" className="w-6 h-6 flex-shrink-0" />
        {t('admin:promotionPlans.offerSettings', 'Special Offer Settings')}
      </h4>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('admin:promotionPlans.availableFrom', 'Available From')}</label>
          <input
            type="datetime-local"
            value={plan.availableFrom ? plan.availableFrom.slice(0, 16) : ''}
            onChange={(e) => onChange({ ...plan, availableFrom: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('admin:promotionPlans.availableTo', 'Available Until')}</label>
          <input
            type="datetime-local"
            value={plan.availableTo ? plan.availableTo.slice(0, 16) : ''}
            onChange={(e) => onChange({ ...plan, availableTo: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 mt-3">
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('admin:promotionPlans.offerLabel', 'Offer Label')}</label>
          <input
            type="text"
            value={plan.offerLabel || ''}
            onChange={(e) => onChange({ ...plan, offerLabel: e.target.value })}
            placeholder={t('admin:ui.promotionPlansManagerForm.eGSpringSaleLimited', 'e.g., Spring Sale, Limited Time')}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('admin:promotionPlans.originalMultiplier', 'Original Price Multiplier')}</label>
          <input
            type="number"
            min="1"
            step="0.1"
            value={plan.originalPriceMultiplier || ''}
            onChange={(e) => onChange({ ...plan, originalPriceMultiplier: parseFloat(e.target.value) || undefined })}
            placeholder={t('admin:ui.promotionPlansManagerForm.eG15Was', 'e.g., 1.5 = was 50% more')}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
      </div>
      {plan.availableFrom && plan.availableTo && new Date(plan.availableTo) <= new Date(plan.availableFrom) && (
        <p className="mt-2 text-xs text-red-600 font-medium">{t('admin:promotionPlans.dateError', 'End date must be after start date')}</p>
      )}
    </div>
  );
};

export default PlanSpecialOfferFields;
