import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AdBannerFormData } from '../../hooks/useAdBannerManager';
import { PAGE_OPTIONS, PLACEMENT_OPTIONS } from '../../hooks/useAdBannerManager';
import AdLocationPreview, { buildAdPreviewUrl } from '../AdLocationPreview';
import { hintCls, inputCls, labelCls, type SetAdField } from './adBannerFormStyles';

/** Where the banner shows: placement, page and a live preview of the spot. */
const AdBannerPlacementFields: React.FC<{ formData: AdBannerFormData; set: SetAdField }> = ({ formData, set }) => {
  const { t, i18n } = useTranslation(['admin']);
  const previewUrl = buildAdPreviewUrl(formData.page, formData.placement, i18n.language);
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>{t('admin:adBanners.placement', 'Placement')} *</label>
          <select
            value={formData.placement}
            onChange={(e) => set('placement', e.target.value as AdBannerFormData['placement'])}
            className={inputCls}
          >
            {PLACEMENT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <p className={hintCls}>{t('admin:adBanners.placementHint', 'Where on the page the banner sits.')}</p>
        </div>
        <div>
          <label className={labelCls}>{t('admin:adBanners.page', 'Target Page')} *</label>
          <select
            value={formData.page}
            onChange={(e) => set('page', e.target.value as AdBannerFormData['page'])}
            className={inputCls}
          >
            {PAGE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <p className={hintCls}>{t('admin:adBanners.pageHint', 'Which page(s) show it. "All Pages" shows everywhere.')}</p>
        </div>
      </div>

      {/* Live location preview */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label className="block text-sm font-medium text-gray-700">{t('admin:adBanners.whereItShows', 'Where it shows')}</label>
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            {t('admin:adBanners.viewOnSite', 'View on site')}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <path d="M15 3h6v6" />
              <path d="M10 14L21 3" />
            </svg>
          </a>
        </div>
        <AdLocationPreview page={formData.page} placement={formData.placement} />
        <p className={hintCls}>
          {t('admin:adBanners.viewOnSiteHint', 'Opens the page in a new tab with the ad slot highlighted so you can see exactly how it looks.')}
        </p>
      </div>
    </>
  );
};

export default AdBannerPlacementFields;
