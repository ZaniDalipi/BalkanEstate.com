import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SystemSettingsData } from '../../../domain/systemSettings';

/** The pricing tab: promotions, discount codes and price limits. */
const PricingSettingsTab: React.FC<{ settings: SystemSettingsData; handleInputChange: (key: string, value: string | number | boolean) => void }> = ({ settings, handleInputChange }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {[
          { key: 'enableDiscounts', label: t('admin:settings.enableDiscountCodes'), desc: t('admin:settings.enableDiscountCodesDesc') },
          { key: 'enablePromotions', label: t('admin:settings.enablePromotions'), desc: t('admin:settings.enablePromotionsDesc') },
        ].map(item => (
          <div key={item.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900">{item.label}</p>
              <p className="text-sm text-gray-500">{item.desc}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings[item.key as keyof SystemSettingsData] as boolean}
                onChange={(e) => handleInputChange(item.key, e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-300 peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.maxDiscountPercent')}</label>
          <div className="relative">
            <input
              type="number"
              value={settings.maxDiscountPercent}
              onChange={(e) => handleInputChange('maxDiscountPercent', parseInt(e.target.value))}
              min={0}
              max={100}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-8"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.minListingPrice')}</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">&euro;</span>
            <input
              type="number"
              value={settings.minListingPrice}
              onChange={(e) => handleInputChange('minListingPrice', parseInt(e.target.value))}
              min={0}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent pl-8"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingSettingsTab;
