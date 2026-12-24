import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PricingFormProps } from './pricingFormProps';

/** The name, id, role, tier and description; then the price, currency, billing and duration. */
const ProductBasicsSection: React.FC<PricingFormProps> = ({ editingProduct, setEditingProduct, handleNumberChange }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Basic Info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.productName', 'Product Name')}</label>
          <input
            type="text"
            value={editingProduct.name}
            onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.productId', 'Product ID')}</label>
          <input
            type="text"
            value={editingProduct.productId}
            disabled
            className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.targetRole', 'Target Role')}</label>
          <select
            value={editingProduct.targetRole}
            onChange={(e) => setEditingProduct({ ...editingProduct, targetRole: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="buyer">{t('admin:pricing.form.roles.buyer', 'Buyer')}</option>
            <option value="seller">{t('admin:pricing.form.roles.seller', 'Seller')}</option>
            <option value="agent">{t('admin:pricing.form.roles.agent', 'Agent')}</option>
            <option value="all">{t('admin:pricing.form.roles.all', 'All')}</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.tier', 'Tier')}</label>
          <select
            value={editingProduct.tier || ''}
            onChange={(e) => setEditingProduct({ ...editingProduct, tier: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">{t('admin:pricing.form.tiers.none', 'None')}</option>
            <option value="free">{t('admin:pricing.form.tiers.free', 'Free')}</option>
            <option value="pro">{t('admin:pricing.form.tiers.pro', 'Pro')}</option>
            <option value="agency">{t('admin:pricing.form.tiers.agency', 'Agency')}</option>
            <option value="buyer">{t('admin:pricing.form.tiers.buyer', 'Buyer')}</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.description', 'Description')}</label>
        <textarea
          value={editingProduct.description || ''}
          onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Pricing */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-3">{t('admin:pricing.form.pricingSection', 'Pricing')}</h4>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.priceEuro', 'Price (€)')}</label>
            <input
              type="number"
              value={editingProduct.price}
              onChange={(e) => handleNumberChange('price', e.target.value, 0, true)}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.currency', 'Currency')}</label>
            <select
              value={editingProduct.currency}
              onChange={(e) => setEditingProduct({ ...editingProduct, currency: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.billingPeriod', 'Billing Period')}</label>
            <select
              value={editingProduct.billingPeriod}
              onChange={(e) => setEditingProduct({ ...editingProduct, billingPeriod: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="monthly">{t('admin:pricing.form.billingPeriods.monthly', 'Monthly')}</option>
              <option value="yearly">{t('admin:pricing.form.billingPeriods.yearly', 'Yearly')}</option>
              <option value="weekly">{t('admin:pricing.form.billingPeriods.weekly', 'Weekly')}</option>
              <option value="quarterly">{t('admin:pricing.form.billingPeriods.quarterly', 'Quarterly')}</option>
              <option value="one_time">{t('admin:pricing.form.billingPeriods.oneTime', 'One-time')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.durationDays', 'Duration (days)')}</label>
            <input
              type="number"
              value={editingProduct.durationDays}
              onChange={(e) => handleNumberChange('durationDays', e.target.value, 1)}
              min="1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductBasicsSection;
