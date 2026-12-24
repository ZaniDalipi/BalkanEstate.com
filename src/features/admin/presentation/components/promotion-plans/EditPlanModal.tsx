import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon, EyeIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { PromotionPlan } from '../../../data/promotionPlanAdminApi';
import { PlanCard } from './PlanCard';
import PlanBasicFields from './PlanBasicFields';
import PlanPricingFields from './PlanPricingFields';
import PlanFeaturesEditor from './PlanFeaturesEditor';
import PlanDisplaySettings from './PlanDisplaySettings';

// ============================================================================
// EditPlanModal Component
// ============================================================================

export const EditPlanModal: React.FC<{
  plan: PromotionPlan;
  onChange: (plan: PromotionPlan) => void;
  onSave: () => void;
  onClose: () => void;
  newFeature: string;
  setNewFeature: (v: string) => void;
  onAddFeature: () => void;
  onRemoveFeature: (index: number) => void;
  onApplyPreset: (preset: 'purple' | 'cyan' | 'amber' | 'gray' | 'slate') => void;
  showPreview: boolean;
  setShowPreview: (v: boolean) => void;
  isSaving?: boolean;
}> = ({ plan, onChange, onSave, onClose, newFeature, setNewFeature, onAddFeature, onRemoveFeature, onApplyPreset, showPreview, setShowPreview, isSaving }) => {
  const { t } = useTranslation(['admin', 'common']);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-primary text-white">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <SoftIcon name={plan.id ? 'pencil' : 'plus'} className="w-6 h-6 flex-shrink-0" />
            {plan.id ? t('admin:promotionPlans.editPlan', 'Edit Plan') : t('admin:promotionPlans.createPlan', 'Create Plan')}
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className={`p-2 rounded-lg transition-colors ${showPreview ? 'bg-white/20' : 'hover:bg-white/10'}`}
              title={t('admin:common.preview', 'Preview')}
            >
              <EyeIcon className="w-5 h-5" />
            </button>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg">
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className={`grid gap-6 ${showPreview ? 'lg:grid-cols-2' : ''}`}>
            {/* Form */}
            <div className="space-y-6">
              <PlanBasicFields plan={plan} onChange={onChange} />
              <PlanPricingFields plan={plan} onChange={onChange} />
              <PlanFeaturesEditor plan={plan} newFeature={newFeature} setNewFeature={setNewFeature} onAddFeature={onAddFeature} onRemoveFeature={onRemoveFeature} />
              <PlanDisplaySettings plan={plan} onChange={onChange} onApplyPreset={onApplyPreset} />
            </div>

            {/* Preview */}
            {showPreview && (
              <div className="lg:sticky lg:top-0">
                <div className="bg-gray-100 rounded-xl p-4">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase mb-3">{t('admin:common.preview', 'Preview')}</h4>
                  <PlanCard
                    plan={plan}
                    onEdit={() => {}}
                    onDelete={() => {}}
                    onToggleStatus={() => {}}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-gray-700 bg-white border rounded-xl hover:bg-gray-50 transition-colors"
          >
            {t('common:cancel', 'Cancel')}
          </button>
          <button
            onClick={onSave}
            disabled={isSaving}
            className={`px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors flex items-center gap-2 ${
              isSaving ? 'opacity-70' : ''
            }`}
          >
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                {t('admin:common.saving', 'Saving...')}
              </>
            ) : (
              t('common:save', 'Save Changes')
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
