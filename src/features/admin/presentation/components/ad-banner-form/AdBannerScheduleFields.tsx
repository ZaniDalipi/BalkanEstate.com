import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AdBannerFormData } from '../../hooks/useAdBannerManager';
import { hintCls, inputCls, labelCls, type SetAdField } from './adBannerFormStyles';

/** When and in what order the banner shows, and whether it is active and sticky. */
const AdBannerScheduleFields: React.FC<{ formData: AdBannerFormData; set: SetAdField }> = ({ formData, set }) => {
  const { t } = useTranslation(['admin']);
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>{t('admin:adBanners.startDate', 'Start Date')}</label>
          <input
            type="date"
            value={formData.startDate}
            onChange={(e) => set('startDate', e.target.value)}
            className={inputCls}
          />
          <p className={hintCls}>{t('admin:adBanners.startHint', 'Optional — hidden before this date.')}</p>
        </div>
        <div>
          <label className={labelCls}>{t('admin:adBanners.endDate', 'End Date')}</label>
          <input
            type="date"
            value={formData.endDate}
            onChange={(e) => set('endDate', e.target.value)}
            className={inputCls}
          />
          <p className={hintCls}>{t('admin:adBanners.endHint', 'Optional — hidden after this date.')}</p>
        </div>
        <div>
          <label className={labelCls}>{t('admin:adBanners.order', 'Order')}</label>
          <input
            type="number"
            value={formData.order}
            onChange={(e) => set('order', Number(e.target.value))}
            className={inputCls}
          />
          <p className={hintCls}>{t('admin:adBanners.orderHint', 'Lower shows first. Home rails: 0 = left, 1 = right.')}</p>
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap items-start gap-6 rounded-lg bg-gray-50 border border-gray-200 p-4">
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.isActive}
            onChange={(e) => set('isActive', e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            <span className="block text-sm font-medium text-gray-700">{t('admin:adBanners.activeLabel', 'Active')}</span>
            <span className="block text-xs text-gray-400">{t('admin:adBanners.activeHint', 'Uncheck to hide without deleting.')}</span>
          </span>
        </label>
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.isSticky}
            onChange={(e) => set('isSticky', e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            <span className="block text-sm font-medium text-gray-700">{t('admin:adBanners.stickyLabel', 'Sticky')}</span>
            <span className="block text-xs text-gray-400">{t('admin:adBanners.stickyHint', 'Only affects the sticky bar placements.')}</span>
          </span>
        </label>
      </div>
    </>
  );
};

export default AdBannerScheduleFields;
