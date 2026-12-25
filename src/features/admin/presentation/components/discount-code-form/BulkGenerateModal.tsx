import React from 'react';
import { useTranslation } from 'react-i18next';
import type { BulkForm } from '../../hooks/useDiscountCodeManager';
import DiscountModalHeader from './DiscountModalHeader';
import DiscountFormActions from './DiscountFormActions';

/** The window for generating many codes with a shared prefix. */
interface BulkGenerateModalProps {
  bulkForm: BulkForm;
  setBulkForm: React.Dispatch<React.SetStateAction<BulkForm>>;
  handleBulkFormNumber: (field: keyof BulkForm, value: string, min?: number) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const BulkGenerateModal: React.FC<BulkGenerateModalProps> = ({
  bulkForm,
  setBulkForm,
  handleBulkFormNumber,
  onSubmit,
  onClose,
}) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full">
        <DiscountModalHeader title={t('admin:discountCodes.bulkGenerate', 'Bulk Generate Codes')} onClose={onClose} className="p-6 border-b border-gray-200 flex items-center justify-between" />

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.bulk.numberOfCodes', 'Number of Codes')}
              </label>
              <input
                type="number"
                value={bulkForm.count}
                onChange={(e) => handleBulkFormNumber('count', e.target.value, 1)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                min="1"
                max="1000"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.bulk.codePrefix', 'Code Prefix')}
              </label>
              <input
                type="text"
                value={bulkForm.prefix}
                onChange={(e) => setBulkForm({ ...bulkForm, prefix: e.target.value.toUpperCase() })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.form.discountType', 'Discount Type')}
              </label>
              <select
                value={bulkForm.discountType}
                onChange={(e) => setBulkForm({ ...bulkForm, discountType: e.target.value as typeof bulkForm.discountType })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="percentage">{t('admin:discountCodes.form.percentage', 'Percentage (%)')}</option>
                <option value="fixed">{t('admin:discountCodes.form.fixedAmount', 'Fixed Amount (\u20AC)')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.form.discountValue', 'Discount Value')}
              </label>
              <input
                type="number"
                value={bulkForm.discountValue}
                onChange={(e) => handleBulkFormNumber('discountValue', e.target.value, 1)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                min="1"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.form.validUntil', 'Valid Until')}
              </label>
              <input
                type="datetime-local"
                value={bulkForm.validUntil}
                onChange={(e) => setBulkForm({ ...bulkForm, validUntil: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.bulk.usageLimitEach', 'Usage Limit (each)')}
              </label>
              <input
                type="number"
                value={bulkForm.usageLimit}
                onChange={(e) => handleBulkFormNumber('usageLimit', e.target.value, 1)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                min="1"
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              {t('admin:discountCodes.bulk.generateInfo', 'This will generate {{count}} codes with random suffixes like: {{prefix}}-XXXXX', { count: bulkForm.count, prefix: bulkForm.prefix })}
            </p>
          </div>

          <DiscountFormActions onClose={onClose} submitLabel={t('admin:discountCodes.bulk.generateCodes', 'Generate Codes')} />
        </form>
      </div>
    </div>
  );
};
