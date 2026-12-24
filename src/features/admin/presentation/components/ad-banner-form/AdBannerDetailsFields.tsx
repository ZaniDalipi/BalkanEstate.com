import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AdBannerFormData } from '../../hooks/useAdBannerManager';
import { hintCls, inputCls, labelCls, type SetAdField } from './adBannerFormStyles';

/** The banner's title, advertiser, link and contact. */
const AdBannerDetailsFields: React.FC<{ formData: AdBannerFormData; set: SetAdField }> = ({ formData, set }) => {
  const { t } = useTranslation(['admin']);
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>{t('admin:adBanners.bannerTitle', 'Title / Label')} *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => set('title', e.target.value)}
            className={inputCls}
            placeholder={t('admin:adBanners.titlePlaceholder', 'e.g. Summer campaign — Bank X')}
            required
          />
          <p className={hintCls}>{t('admin:adBanners.titleHint', 'Internal name only — not shown to visitors.')}</p>
        </div>
        <div>
          <label className={labelCls}>{t('admin:adBanners.advertiser', 'Advertiser')} *</label>
          <input
            type="text"
            value={formData.advertiserName}
            onChange={(e) => set('advertiserName', e.target.value)}
            className={inputCls}
            placeholder={t('admin:adBanners.advertiserPlaceholder', 'Company name')}
            required
          />
          <p className={hintCls}>{t('admin:adBanners.advertiserHint', 'The company buying this slot.')}</p>
        </div>
      </div>

      {/* Link */}
      <div>
        <label className={labelCls}>{t('admin:adBanners.linkUrl', 'Link URL')} *</label>
        <input
          type="text"
          inputMode="url"
          value={formData.linkUrl}
          onChange={(e) => set('linkUrl', e.target.value)}
          className={inputCls}
          placeholder="advertiser.com"
          required
        />
        <p className={hintCls}>{t('admin:adBanners.linkHint', 'Where visitors go when they click the banner (opens in a new tab). No need to type https:// — we add it automatically.')}</p>
      </div>

      {/* Advertiser contact */}
      <div>
        <label className={labelCls}>{t('admin:adBanners.advertiserContact', 'Advertiser Contact')}</label>
        <input
          type="text"
          value={formData.advertiserContact}
          onChange={(e) => set('advertiserContact', e.target.value)}
          className={inputCls}
          placeholder={t('admin:adBanners.contactPlaceholder', 'Email or phone')}
        />
        <p className={hintCls}>{t('admin:adBanners.contactHint', 'For your billing records only — never shown publicly.')}</p>
      </div>
    </>
  );
};

export default AdBannerDetailsFields;
