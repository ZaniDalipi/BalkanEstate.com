import React from 'react';
import { useTranslation } from 'react-i18next';
import type { NewCodeForm } from '../../hooks/useDiscountCodeManager';

/** Where a code comes from, with a line on what each source is for. */
const CodeSourceField: React.FC<{
  newCode: NewCodeForm;
  setNewCode: React.Dispatch<React.SetStateAction<NewCodeForm>>;
}> = ({ newCode, setNewCode }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {t('admin:discountCodes.form.codeTypeSource', 'Code Type/Source')}
      </label>
      <select
        value={newCode.source}
        onChange={(e) => setNewCode({ ...newCode, source: e.target.value })}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
      >
        <option value="admin">{t('admin:discountCodes.form.sourceAdmin', 'Admin (General)')}</option>
        <option value="promotion">{t('admin:discountCodes.form.sourcePromotion', 'Listing Promotion')}</option>
        <option value="seasonal">{t('admin:discountCodes.form.sourceSeasonal', 'Seasonal Campaign')}</option>
        <option value="referral">{t('admin:discountCodes.form.sourceReferral', 'Referral Program')}</option>
      </select>
      <p className="text-xs text-gray-500 mt-1">
        {newCode.source === 'promotion' && t('admin:discountCodes.form.sourcePromotionDesc', 'Use for discounts on listing promotions (15-day featured boost)')}
        {newCode.source === 'seasonal' && t('admin:discountCodes.form.sourceSeasonalDesc', 'Use for holiday/seasonal marketing campaigns')}
        {newCode.source === 'referral' && t('admin:discountCodes.form.sourceReferralDesc', 'Use for user referral rewards')}
        {newCode.source === 'admin' && t('admin:discountCodes.form.sourceAdminDesc', 'General purpose discount codes')}
      </p>
    </div>
  );
};

export default CodeSourceField;
