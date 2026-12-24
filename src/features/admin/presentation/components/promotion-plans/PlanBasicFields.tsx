import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PromotionPlan } from '../../../data/promotionPlanAdminApi';

/** The plan's name, icon, description and the other basic fields. */
const PlanBasicFields: React.FC<{ plan: PromotionPlan; onChange: (plan: PromotionPlan) => void }> = ({ plan, onChange }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:promotionPlans.name', 'Name')} *</label>
          <input
            type="text"
            value={plan.name}
            onChange={(e) => onChange({ ...plan, name: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
            placeholder={t('admin:ui.promotionPlansManagerForm.eGFeatured', 'e.g., Featured')}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:promotionPlans.icon', 'Icon (Emoji)')}</label>
          <input
            type="text"
            value={plan.icon || ''}
            onChange={(e) => onChange({ ...plan, icon: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-2xl"
            placeholder="⭐"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:promotionPlans.description', 'Description')}</label>
        <input
          type="text"
          value={plan.description || ''}
          onChange={(e) => onChange({ ...plan, description: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
          placeholder={t('admin:ui.promotionPlansManagerForm.shortDescription', 'Short description')}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:promotionPlans.tier', 'Tier')}</label>
          <select
            value={plan.tier}
            onChange={(e) => onChange({ ...plan, tier: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            {plan.category === 'listing' ? (
              <>
                <option value="featured">{t('admin:ui.promotionPlansManagerForm.featured', 'Featured')}</option>
                <option value="highlight">{t('admin:ui.promotionPlansManagerForm.highlight', 'Highlight')}</option>
                <option value="premium">{t('admin:ui.promotionPlansManagerForm.premium', 'Premium')}</option>
              </>
            ) : (
              <>
                <option value="featured">{t('admin:ui.promotionPlansManagerForm.featured', 'Featured')}</option>
                <option value="addon">{t('admin:ui.promotionPlansManagerForm.addOn', 'Add-on')}</option>
              </>
            )}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:promotionPlans.displayOrder', 'Display Order')}</label>
          <input
            type="number"
            value={plan.displayOrder}
            onChange={(e) => onChange({ ...plan, displayOrder: parseInt(e.target.value) || 0 })}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>
    </>
  );
};

export default PlanBasicFields;
