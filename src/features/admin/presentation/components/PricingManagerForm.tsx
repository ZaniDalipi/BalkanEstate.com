import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheckIcon, XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PricingFormProps } from './pricing-form/pricingFormProps';
import ProductBasicsSection from './pricing-form/ProductBasicsSection';
import ProductLimitsSection from './pricing-form/ProductLimitsSection';
import ProductAllowancesSection from './pricing-form/ProductAllowancesSection';
import ProductFeaturesSection from './pricing-form/ProductFeaturesSection';
import ProductDisplaySection from './pricing-form/ProductDisplaySection';
import ProductIntegrationSection from './pricing-form/ProductIntegrationSection';

/** Admin › Pricing: the product edit dialog. Each section edits part of the product. */
const PricingManagerForm: React.FC<PricingFormProps> = (sectionProps) => {
  const { t } = useTranslation(['admin', 'common']);
  const { onClose, onSave, isSaving } = sectionProps;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b bg-primary text-white">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <SoftIcon name="pencil" className="w-6 h-6 flex-shrink-0" />
            {t('admin:pricing.editProduct', 'Edit Product')}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <ProductBasicsSection {...sectionProps} />
          <ProductLimitsSection {...sectionProps} />
          <ProductAllowancesSection {...sectionProps} />
          <ProductFeaturesSection {...sectionProps} />
          <ProductDisplaySection {...sectionProps} />
          <ProductIntegrationSection {...sectionProps} />
        </div>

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
                {t('common:saving', 'Saving...')}
              </>
            ) : (
              <>
                <ShieldCheckIcon className="w-4 h-4" />
                {t('common:save', 'Save Changes')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PricingManagerForm;
