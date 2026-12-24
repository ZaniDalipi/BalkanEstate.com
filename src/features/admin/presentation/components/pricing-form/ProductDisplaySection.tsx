import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PricingFormProps } from './pricingFormProps';

/** Display order, badge, highlighting and the card colours. */
const ProductDisplaySection: React.FC<PricingFormProps> = ({ editingProduct, setEditingProduct }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Display Settings & Highlighted */}
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
        <h4 className="font-semibold text-purple-900 mb-3">{t('admin:pricing.form.displaySection', 'Display Settings')}</h4>

        {/* Highlighted - Make it prominent */}
        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-3 mb-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={editingProduct.highlighted}
              onChange={(e) => setEditingProduct({ ...editingProduct, highlighted: e.target.checked })}
              className="w-5 h-5 text-yellow-600 rounded focus:ring-yellow-500"
            />
            <div>
              <span className="text-sm font-semibold text-yellow-800">{t('admin:pricing.form.highlightedPlan', 'Highlighted / Featured Plan')}</span>
              <p className="text-xs text-yellow-700">{t('admin:pricing.form.highlightedPlanDesc', 'Show with special styling on pricing page (golden border, "Most Popular" effect)')}</p>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.badgeText', 'Badge Text')}</label>
            <input
              type="text"
              value={editingProduct.badge || ''}
              onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })}
              placeholder={t('admin:pricing.form.badgePlaceholder', 'e.g., BEST VALUE')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.badgeColor', 'Badge Color')}</label>
            <select
              value={editingProduct.badgeColor || ''}
              onChange={(e) => setEditingProduct({ ...editingProduct, badgeColor: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="">{t('admin:pricing.form.colors.default', 'Default')}</option>
              <option value="red">{t('admin:pricing.form.colors.red', 'Red')}</option>
              <option value="green">{t('admin:pricing.form.colors.green', 'Green')}</option>
              <option value="blue">{t('admin:pricing.form.colors.blue', 'Blue')}</option>
              <option value="amber">{t('admin:pricing.form.colors.amber', 'Amber')}</option>
              <option value="purple">{t('admin:pricing.form.colors.purple', 'Purple')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:pricing.form.displayOrder', 'Display Order')}</label>
            <input
              type="number"
              value={editingProduct.displayOrder}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, displayOrder: parseInt(e.target.value) || 0 })
              }
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Card Style Customization */}
        <div className="mt-4 pt-4 border-t border-purple-200">
          <h5 className="text-sm font-medium text-purple-800 mb-2">{t('admin:pricing.form.cardStyle', 'Card Style (Optional)')}</h5>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-600 mb-1">{t('admin:pricing.form.backgroundColor', 'Background Color')}</label>
              <input
                type="text"
                value={editingProduct.cardStyle?.backgroundColor || ''}
                onChange={(e) => setEditingProduct({
                  ...editingProduct,
                  cardStyle: { ...editingProduct.cardStyle, backgroundColor: e.target.value }
                })}
                placeholder={t('admin:pricing.form.backgroundPlaceholder', '#ffffff or gradient')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">{t('admin:pricing.form.borderColor', 'Border Color')}</label>
              <input
                type="text"
                value={editingProduct.cardStyle?.borderColor || ''}
                onChange={(e) => setEditingProduct({
                  ...editingProduct,
                  cardStyle: { ...editingProduct.cardStyle, borderColor: e.target.value }
                })}
                placeholder={t('admin:pricing.form.borderPlaceholder', '#e5e7eb')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">{t('admin:pricing.form.textColor', 'Text Color')}</label>
              <input
                type="text"
                value={editingProduct.cardStyle?.textColor || ''}
                onChange={(e) => setEditingProduct({
                  ...editingProduct,
                  cardStyle: { ...editingProduct.cardStyle, textColor: e.target.value }
                })}
                placeholder={t('admin:pricing.form.textPlaceholder', '#1f2937')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductDisplaySection;
