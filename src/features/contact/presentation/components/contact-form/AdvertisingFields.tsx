import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ContactFormData } from '../../../domain/contact';
import { AD_PAGE_OPTIONS, AD_PLACEMENT_OPTIONS } from '../../../domain/contactOptions';
import { AdCreativeUpload } from './AdCreativeUpload';

interface Props {
  formData: ContactFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onAdImageSelect?: (file: File) => void;
  onAdImageClear?: () => void;
  isAdImageUploading: boolean;
}

/** Advertising details: which page and placement, and the creative. */
export const AdvertisingFields: React.FC<Props> = ({ formData, onChange, onAdImageSelect, onAdImageClear, isAdImageUploading }) => {
  const { t } = useTranslation(['contact', 'common']);
  return (
    <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-4">
      <p className="text-sm font-semibold text-indigo-900">
        {t('contact:advertising.heading', 'Where would you like your ad?')}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ad-page" className="block text-xs font-medium text-indigo-900 mb-1">
            {t('contact:advertising.page', 'Page')}
          </label>
          <select
            id="ad-page"
            name="adPage"
            value={formData.adPage || 'all'}
            onChange={onChange}
            className="w-full px-3 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          >
            {AD_PAGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{t(`contact:adPages.${o.value}`, o.label)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ad-placement" className="block text-xs font-medium text-indigo-900 mb-1">
            {t('contact:advertising.placement', 'Placement')}
          </label>
          <select
            id="ad-placement"
            name="adPlacement"
            value={formData.adPlacement || 'in-content'}
            onChange={onChange}
            className="w-full px-3 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          >
            {AD_PLACEMENT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{t(`contact:adPlacements.${o.value}`, o.label)}</option>
            ))}
          </select>
        </div>
      </div>

      <AdCreativeUpload
        adImageUrl={formData.adImageUrl}
        isAdImageUploading={isAdImageUploading}
        onAdImageSelect={onAdImageSelect}
        onAdImageClear={onAdImageClear}
      />
    </div>
  );
};
