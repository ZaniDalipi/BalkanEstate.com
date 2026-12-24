import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon, TrashIcon, ChevronUpIcon, ChevronDownIcon } from '@/src/shared/icons';
import { availablePlaceholders, replacePlaceholders, hasPlaceholders } from '@/src/shared/utils/featurePlaceholders';
import type { PricingFormProps } from './pricingFormProps';

/** The feature list: reorder, edit inline with a preview, remove, add, insert placeholders. */
const ProductFeaturesSection: React.FC<PricingFormProps> = ({ editingProduct, newFeature, setNewFeature, editingFeatureIndex, editingFeatureValue, setEditingFeatureValue, handleAddFeature, handleRemoveFeature, handleMoveFeature, handleFeatureKeyDown, insertPlaceholder, startEditingFeature, saveEditingFeature }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Features */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
        <h4 className="font-semibold text-indigo-900 mb-3">{t('admin:pricing.featuresDescription', 'Features (displayed in pricing page)')}</h4>

        {/* Features List with Reordering */}
        <div className="space-y-2 mb-4">
          {(editingProduct.features || []).map((feature, index) => (
            <div
              key={index}
              className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-indigo-100 group"
            >
              {/* Reorder buttons */}
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => handleMoveFeature(index, 'up')}
                  disabled={index === 0}
                  className={`p-0.5 rounded transition-colors ${
                    index === 0
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                  }`}
                  title={t('admin:ui.pricingManagerForm.moveUp', 'Move up')}
                >
                  <ChevronUpIcon className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveFeature(index, 'down')}
                  disabled={index === editingProduct.features.length - 1}
                  className={`p-0.5 rounded transition-colors ${
                    index === editingProduct.features.length - 1
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                  }`}
                  title={t('admin:ui.pricingManagerForm.moveDown', 'Move down')}
                >
                  <ChevronDownIcon className="w-3 h-3" />
                </button>
              </div>

              {/* Feature text - editable */}
              <div className="flex-1">
                {editingFeatureIndex === index ? (
                  <input
                    type="text"
                    value={editingFeatureValue}
                    onChange={(e) => setEditingFeatureValue(e.target.value)}
                    onBlur={saveEditingFeature}
                    onKeyDown={handleFeatureKeyDown}
                    autoFocus
                    className="w-full text-sm text-gray-700 px-2 py-1 border border-indigo-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder={t('admin:pricing.featurePlaceholder', 'e.g., {listingsLimit} listings per month')}
                  />
                ) : (
                  <div
                    onClick={() => startEditingFeature(index, feature)}
                    className="text-sm text-gray-700 cursor-text hover:bg-indigo-50 px-2 py-1 rounded -mx-2 -my-1 transition-colors"
                    title={t('admin:common.edit', 'Click to edit')}
                  >
                    {feature}
                  </div>
                )}
                {/* Preview with actual values */}
                {hasPlaceholders(editingFeatureIndex === index ? editingFeatureValue : feature) && (
                  <div className="text-xs text-indigo-500 mt-0.5">
                    {t('admin:pricing.preview', 'Preview')}: {replacePlaceholders(editingFeatureIndex === index ? editingFeatureValue : feature, editingProduct)}
                  </div>
                )}
              </div>

              {/* Delete button */}
              <button
                type="button"
                onClick={() => handleRemoveFeature(index)}
                className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors opacity-60 group-hover:opacity-100"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
          {(!editingProduct.features || editingProduct.features.length === 0) && (
            <p className="text-sm text-gray-500 italic py-2">{t('admin:pricing.noFeatures', 'No features added yet')}</p>
          )}
        </div>

        {/* Add Feature Input */}
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={newFeature}
            onChange={(e) => setNewFeature(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddFeature())}
            placeholder={t('admin:pricing.featurePlaceholder', 'e.g., {listingsLimit} listings per month')}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <button
            type="button"
            onClick={handleAddFeature}
            disabled={!newFeature.trim()}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PlusIcon className="w-4 h-4" />
            {t('common:add', 'Add')}
          </button>
        </div>

        {/* Available Placeholders */}
        <div className="bg-white border border-indigo-200 rounded-lg p-3">
          <p className="text-xs font-semibold text-indigo-800 mb-2">
            {t('admin:pricing.placeholders.title', 'Available Placeholders')} ({t('admin:pricing.placeholders.description', 'click to insert')}):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {availablePlaceholders.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => insertPlaceholder(p.key)}
                className="px-2 py-1 text-xs bg-indigo-100 text-indigo-700 rounded-md hover:bg-indigo-200 transition-colors font-mono"
                title={t(`admin:pricing.placeholders.${p.key.replace(/[{}]/g, '')}Desc`, p.description)}
              >
                {p.key}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {t('admin:pricing.placeholders.description', 'Use placeholders to dynamically show values from the product.')}
          </p>
        </div>
      </div>
    </>
  );
};

export default ProductFeaturesSection;
