import React from 'react';
import { useTranslation } from 'react-i18next';

/** Cancel and submit at the foot of a discount form. */
const DiscountFormActions: React.FC<{ onClose: () => void; submitLabel: string }> = ({ onClose, submitLabel }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="flex gap-3 pt-4">
      <button
        type="button"
        onClick={onClose}
        className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
      >
        {t('admin:common.cancel', 'Cancel')}
      </button>
      <button
        type="submit"
        className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
      >
        {submitLabel}
      </button>
    </div>
  );
};

export default DiscountFormActions;
