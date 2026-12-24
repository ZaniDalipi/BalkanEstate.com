import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon, TrashIcon, CheckIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PromotionPlan } from '../../../data/promotionPlanAdminApi';

/** The plan's feature list: add and remove. */
const PlanFeaturesEditor: React.FC<{
  plan: PromotionPlan;
  newFeature: string;
  setNewFeature: (v: string) => void;
  onAddFeature: () => void;
  onRemoveFeature: (index: number) => void;
}> = ({ plan, newFeature, setNewFeature, onAddFeature, onRemoveFeature }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-4">
      <h4 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
        <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
        {t('admin:promotionPlans.features', 'Features')}
      </h4>
      <div className="space-y-2 mb-3 max-h-32 overflow-y-auto">
        {plan.features.map((feature, index) => (
          <div key={index} className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg">
            <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0" />
            <span className="flex-1 text-sm">{feature}</span>
            <button
              onClick={() => onRemoveFeature(index)}
              className="p-1 text-red-500 hover:bg-red-50 rounded"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={newFeature}
          onChange={(e) => setNewFeature(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), onAddFeature())}
          placeholder={t('admin:promotionPlans.addFeature', 'Add a feature...')}
          className="flex-1 px-3 py-2 border rounded-lg"
        />
        <button
          onClick={onAddFeature}
          className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          <PlusIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PlanFeaturesEditor;
