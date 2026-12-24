import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PricingFormProps } from './pricingFormProps';

/** Agency/enterprise options and the Stripe ids. */
const ProductIntegrationSection: React.FC<PricingFormProps> = ({ editingProduct, setEditingProduct, handleNumberChange }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Agency/Enterprise Features */}
      <div className="bg-violet-50 border border-violet-200 rounded-lg p-4">
        <h4 className="font-semibold text-violet-900 mb-3">{t('admin:pricing.form.agencySection', 'Agency / Enterprise Features')}</h4>
        <p className="text-xs text-violet-700 mb-3">{t('admin:pricing.form.agencySectionDesc', 'Special features for agency tier subscriptions')}</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.agentCouponsPerMonth', 'Agent Coupons/month')}</label>
            <input
              type="number"
              value={editingProduct.agentCoupons}
              onChange={(e) => handleNumberChange('agentCoupons', e.target.value, 0)}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">{t('admin:pricing.form.agentCouponsHelp', 'Coupons to invite agents to the agency')}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.maxSubscriptions', 'Max Subscriptions')}</label>
            <input
              type="number"
              value={editingProduct.maxActiveSubscriptions || 0}
              onChange={(e) => setEditingProduct({ ...editingProduct, maxActiveSubscriptions: parseInt(e.target.value) || 0 })}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">{t('admin:pricing.form.maxSubscriptionsHelp', '0 = unlimited')}</p>
          </div>
        </div>
      </div>

      {/* Stripe */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 mb-3">{t('admin:pricing.form.stripeSection', 'Stripe Integration')}</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.stripeProductId', 'Stripe Product ID')}</label>
            <input
              type="text"
              value={editingProduct.externalProductId || ''}
              onChange={(e) => setEditingProduct({ ...editingProduct, externalProductId: e.target.value })}
              placeholder={t('admin:pricing.form.stripeProductPlaceholder', 'prod_...')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.stripePriceId', 'Stripe Price ID')}</label>
            <input
              type="text"
              value={editingProduct.externalPriceId || ''}
              onChange={(e) => setEditingProduct({ ...editingProduct, externalPriceId: e.target.value })}
              placeholder={t('admin:pricing.form.stripePricePlaceholder', 'price_...')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductIntegrationSection;
