import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EmailPreviewTheme } from '../../../domain/siteSettingsFields';

const SIZES = {
  md: { button: 'gap-1.5 px-3 py-1.5', icon: 'w-3.5 h-3.5' },
  sm: { button: 'gap-1 px-2.5 py-1', icon: 'w-3 h-3' },
} as const;

/** A light/dark switch (the colour set being edited, or the preview's theme). */
export const ThemeToggle: React.FC<{
  value: EmailPreviewTheme;
  onChange: (theme: EmailPreviewTheme) => void;
  size: keyof typeof SIZES;
}> = ({ value, onChange, size }) => {
  const { t } = useTranslation(['admin']);
  const cls = SIZES[size];
  return (
    <div className="flex items-center bg-gray-200 rounded-lg p-0.5">
      <button
        type="button"
        onClick={() => onChange('light')}
        className={`flex items-center ${cls.button} text-xs font-medium rounded-md transition-colors ${
          value === 'light'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <svg className={cls.icon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        {t('admin:ui.siteSettingsManager.light', 'Light')}
      </button>
      <button
        type="button"
        onClick={() => onChange('dark')}
        className={`flex items-center ${cls.button} text-xs font-medium rounded-md transition-colors ${
          value === 'dark'
            ? 'bg-gray-800 text-white shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <svg className={cls.icon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
        {t('admin:ui.siteSettingsManager.dark', 'Dark')}
      </button>
    </div>
  );
};
