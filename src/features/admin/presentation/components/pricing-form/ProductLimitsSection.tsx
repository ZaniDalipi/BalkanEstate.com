import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { ResidenceLimitsFields } from '../ResidenceLimitsFields';
import type { PricingFormProps } from './pricingFormProps';

/** The listing limit and the promotion coupons. */
const ProductLimitsSection: React.FC<PricingFormProps> = ({ editingProduct, handleNumberChange }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Limits */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <h4 className="font-semibold text-green-900 mb-3">{t('admin:pricing.form.limitsSection', 'Limits & Quotas')}</h4>

        <ResidenceLimitsFields product={editingProduct} onNumber={handleNumberChange} />

        {/* Listings Limit - Most important for sellers/agents */}
        <div className="bg-white border-2 border-green-300 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <SoftIcon name="home" className="w-6 h-6 flex-shrink-0" />
            <h5 className="font-semibold text-green-800">{t('admin:pricing.form.listingsLimit', 'Listings Limit')}</h5>
          </div>
          <p className="text-xs text-gray-600 mb-2">{t('admin:pricing.form.listingsLimitDesc', 'Maximum number of active property listings allowed for this plan')}</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.activeListings', 'Active Listings')}</label>
              <input
                type="number"
                value={editingProduct.listingsLimit}
                onChange={(e) => handleNumberChange('listingsLimit', e.target.value, -1)}
                min="-1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-lg font-semibold"
              />
              <p className="text-xs text-gray-500 mt-1">{t('admin:pricing.form.listingsLimitHelp', '-1 = unlimited | Free: 3 | Pro: 20 | Agency: 500')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.savedSearches', 'Saved Searches')}</label>
            <input
              type="number"
              value={editingProduct.savedSearchesLimit}
              onChange={(e) => handleNumberChange('savedSearchesLimit', e.target.value, -1)}
              min="-1"
              placeholder={t('admin:ui.pricingManagerForm.n1ForUnlimited', '-1 for unlimited')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">{t('admin:pricing.form.unlimitedHelp', '-1 = unlimited')}</p>
          </div>
        </div>

        <h5 className="font-medium text-green-800 mb-2 text-sm">{t('admin:pricing.form.promoCouponsPerMonth', 'Promotion Coupons (per month)')}</h5>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.totalPromos', 'Total Promos')}</label>
            <input
              type="number"
              value={editingProduct.promotionCoupons}
              onChange={(e) => handleNumberChange('promotionCoupons', e.target.value, 0)}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.premium', 'Premium')}</label>
            <input
              type="number"
              value={editingProduct.premiumCoupons || 0}
              onChange={(e) => handleNumberChange('premiumCoupons', e.target.value, 0)}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.highlighted', 'Highlighted')}</label>
            <input
              type="number"
              value={editingProduct.highlightedCoupons || 0}
              onChange={(e) => handleNumberChange('highlightedCoupons', e.target.value, 0)}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.featured', 'Featured')}</label>
            <input
              type="number"
              value={editingProduct.featuredCoupons || 0}
              onChange={(e) => handleNumberChange('featuredCoupons', e.target.value, 0)}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductLimitsSection;
