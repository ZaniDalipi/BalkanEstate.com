import React from 'react';
import { useTranslation } from 'react-i18next';
import type { NewCodeForm } from '../../hooks/useDiscountCodeManager';
import DiscountModalHeader from './DiscountModalHeader';
import DiscountFormActions from './DiscountFormActions';
import CodeSourceField from './CodeSourceField';
import ApplicablePlansField from './ApplicablePlansField';

/** The window for creating one discount code. */
interface CreateCodeModalProps {
  newCode: NewCodeForm;
  setNewCode: React.Dispatch<React.SetStateAction<NewCodeForm>>;
  handleNewCodeNumber: (field: keyof NewCodeForm, value: string, min?: number) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const CreateCodeModal: React.FC<CreateCodeModalProps> = ({
  newCode,
  setNewCode,
  handleNewCodeNumber,
  onSubmit,
  onClose,
}) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <DiscountModalHeader title={t('admin:discountCodes.createCode', 'Create Discount Code')} onClose={onClose} className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white" />

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:discountCodes.form.code', 'Code')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newCode.code}
              onChange={(e) => setNewCode({ ...newCode, code: e.target.value.toUpperCase() })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg font-mono"
              placeholder={t('admin:discountCodes.form.codePlaceholder', 'SUMMER2024')}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.form.discountType', 'Discount Type')}
              </label>
              <select
                value={newCode.discountType}
                onChange={(e) => setNewCode({ ...newCode, discountType: e.target.value as typeof newCode.discountType })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="percentage">{t('admin:discountCodes.form.percentage', 'Percentage (%)')}</option>
                <option value="fixed">{t('admin:discountCodes.form.fixedAmount', 'Fixed Amount (\u20AC)')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.form.discountValue', 'Discount Value')} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={newCode.discountValue}
                onChange={(e) => handleNewCodeNumber('discountValue', e.target.value, 1)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                min="1"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.form.validUntil', 'Valid Until')} <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={newCode.validUntil}
                onChange={(e) => setNewCode({ ...newCode, validUntil: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:discountCodes.form.usageLimit', 'Usage Limit')}
              </label>
              <input
                type="number"
                value={newCode.usageLimit}
                onChange={(e) => handleNewCodeNumber('usageLimit', e.target.value, 1)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                min="1"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:discountCodes.form.minPurchaseAmount', 'Minimum Purchase Amount (\u20AC)')}
            </label>
            <input
              type="number"
              value={newCode.minimumPurchaseAmount}
              onChange={(e) => handleNewCodeNumber('minimumPurchaseAmount', e.target.value, 0)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              min="0"
            />
          </div>

          <CodeSourceField newCode={newCode} setNewCode={setNewCode} />

          <ApplicablePlansField newCode={newCode} setNewCode={setNewCode} />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:discountCodes.form.description', 'Description')}
            </label>
            <textarea
              value={newCode.description}
              onChange={(e) => setNewCode({ ...newCode, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              rows={3}
              placeholder={t('admin:discountCodes.form.descriptionPlaceholder', 'Internal note about this code...')}
            />
          </div>

          <DiscountFormActions onClose={onClose} submitLabel={t('admin:discountCodes.form.createCode', 'Create Code')} />
        </form>
      </div>
    </div>
  );
};
