import React from 'react';
import { useTranslation } from 'react-i18next';

/** Quick presets; the 100% test preset only outside production. */
const CouponPresets: React.FC<{ applyPreset: (preset: 'test100' | 'welcome' | 'seasonal') => void }> = ({ applyPreset }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="px-6 pt-4 flex gap-2">
      {/* Test preset only shown in development */}
      {import.meta.env.MODE !== 'production' && (
        <button
          type="button"
          onClick={() => applyPreset('test100')}
          className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
        >
          {t('admin:promotionCoupons.presets.test100', 'Test 100% Off')}
        </button>
      )}
      <button
        type="button"
        onClick={() => applyPreset('welcome')}
        className="px-3 py-1.5 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
      >
        {t('admin:promotionCoupons.presets.welcome', 'Welcome 15%')}
      </button>
      <button
        type="button"
        onClick={() => applyPreset('seasonal')}
        className="px-3 py-1.5 text-xs bg-amber-100 text-amber-700 rounded hover:bg-amber-200"
      >
        {t('admin:promotionCoupons.presets.seasonal', 'Seasonal 25%')}
      </button>
    </div>
  );
};

export default CouponPresets;
