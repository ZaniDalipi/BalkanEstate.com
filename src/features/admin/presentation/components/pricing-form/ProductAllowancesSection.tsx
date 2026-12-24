import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PricingFormProps } from './pricingFormProps';

/** AI allowances, buyer features, the free trial and grace period. */
const ProductAllowancesSection: React.FC<PricingFormProps> = ({ editingProduct, setEditingProduct, handleNumberChange }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* AI Limits */}
      <div className="bg-cyan-50 border border-cyan-200 rounded-lg p-4">
        <h4 className="font-semibold text-cyan-900 mb-3">{t('admin:pricing.form.aiSection', 'AI & Insights Limits')}</h4>
        <p className="text-xs text-cyan-700 mb-3">{t('admin:pricing.form.aiSectionHelp', 'Use -1 for unlimited')}</p>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.aiMessagesPerMonth', 'AI Messages/mo')}</label>
            <input
              type="number"
              value={editingProduct.aiMessagesLimit ?? 0}
              onChange={(e) => handleNumberChange('aiMessagesLimit', e.target.value, -1)}
              min="-1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.insightsPerMonth', 'Insights/mo')}</label>
            <input
              type="number"
              value={editingProduct.aiInsightsLimit ?? 0}
              onChange={(e) => handleNumberChange('aiInsightsLimit', e.target.value, -1)}
              min="-1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.imageDescPerMonth', 'Image Desc/mo')}</label>
            <input
              type="number"
              value={editingProduct.imageDescriptionLimit ?? 0}
              onChange={(e) => handleNumberChange('imageDescriptionLimit', e.target.value, -1)}
              min="-1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Buyer Features */}
      <div className="bg-sky-50 border border-sky-200 rounded-lg p-4">
        <h4 className="font-semibold text-sky-900 mb-3">{t('admin:pricing.form.buyerSection', 'Buyer Features')}</h4>
        <div className="grid grid-cols-2 gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={editingProduct.earlyAccessListings || false}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, earlyAccessListings: e.target.checked })
              }
              className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
            />
            <span className="text-sm text-gray-700">{t('admin:pricing.form.earlyAccess', 'Early Access to New Listings')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={editingProduct.advancedMarketInsights || false}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, advancedMarketInsights: e.target.checked })
              }
              className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
            />
            <span className="text-sm text-gray-700">{t('admin:pricing.form.advancedInsights', 'Advanced Market Insights')}</span>
          </label>
        </div>
      </div>

      {/* Trial & Grace */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <h4 className="font-semibold text-amber-900 mb-3">{t('admin:pricing.form.trialSection', 'Trial & Grace Period')}</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="flex items-center gap-2 cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={editingProduct.hasFreeTrial}
                onChange={(e) => setEditingProduct({ ...editingProduct, hasFreeTrial: e.target.checked })}
                className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
              />
              <span className="text-sm font-medium text-gray-700">{t('admin:pricing.form.hasFreeTrial', 'Has Free Trial')}</span>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.trialDays', 'Trial Days')}</label>
            <input
              type="number"
              value={editingProduct.trialPeriodDays || 0}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, trialPeriodDays: parseInt(e.target.value) || 0 })
              }
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.gracePeriodDays', 'Grace Period (days)')}</label>
            <input
              type="number"
              value={editingProduct.gracePeriodDays}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, gracePeriodDays: parseInt(e.target.value) || 0 })
              }
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductAllowancesSection;
