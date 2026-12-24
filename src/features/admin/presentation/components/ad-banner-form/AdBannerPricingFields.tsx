import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AdBannerFormData } from '../../hooks/useAdBannerManager';
import { hintCls, inputCls, labelCls, type SetAdField } from './adBannerFormStyles';

/** The banner's tier, monthly price and currency (records only). */
const AdBannerPricingFields: React.FC<{ formData: AdBannerFormData; set: SetAdField }> = ({ formData, set }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div>
        <label className={labelCls}>{t('admin:adBanners.category', 'Category / Tier')}</label>
        <input
          type="text"
          value={formData.category}
          onChange={(e) => set('category', e.target.value)}
          className={inputCls}
          placeholder={t('admin:adBanners.categoryPlaceholder', 'e.g. premium')}
        />
        <p className={hintCls}>{t('admin:adBanners.categoryHint', 'Group by pricing tier.')}</p>
      </div>
      <div>
        <label className={labelCls}>{t('admin:adBanners.price', 'Price / month')}</label>
        <input
          type="number"
          min="0"
          step="1"
          value={formData.price}
          onChange={(e) => set('price', e.target.value)}
          className={inputCls}
          placeholder="0"
        />
        <p className={hintCls}>{t('admin:adBanners.priceHint', 'For your records only.')}</p>
      </div>
      <div>
        <label className={labelCls}>{t('admin:adBanners.currency', 'Currency')}</label>
        <input
          type="text"
          maxLength={3}
          value={formData.currency}
          onChange={(e) => set('currency', e.target.value.toUpperCase())}
          className={inputCls}
          placeholder="EUR"
        />
      </div>
    </div>
  );
};

export default AdBannerPricingFields;
