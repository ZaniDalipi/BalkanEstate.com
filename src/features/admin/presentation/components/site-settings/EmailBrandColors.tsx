import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EmailPreviewTheme } from '../../../domain/siteSettingsFields';
import { SettingsColorField } from './SettingsFields';
import { ThemeToggle } from './ThemeToggle';

/** The colour groups, each a list of [translation key, colour field]. */
const GROUPS: { key: string; label: string; grid: string; colors: [string, string][] }[] = [
  { key: 'primary', label: 'Primary', grid: 'sm:grid-cols-3', colors: [['colorPrimary', 'primary'], ['colorPrimaryDark', 'primaryDark'], ['colorAccent', 'accent']] },
  { key: 'text', label: 'Text', grid: 'sm:grid-cols-2', colors: [['colorText', 'text'], ['colorTextMuted', 'textMuted']] },
  { key: 'background', label: 'Background', grid: 'sm:grid-cols-2', colors: [['colorBackground', 'background'], ['colorBackgroundAlt', 'backgroundAlt']] },
];

/** The email brand colours, light or dark set. */
const EmailBrandColors: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const [theme, setTheme] = useState<EmailPreviewTheme>('light');
  const parent = theme === 'light' ? 'emailBrandColors' : 'emailBrandColorsDark';
  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold text-gray-800">{t('admin:siteSettings.email.brandColors')}</h3>
        <ThemeToggle value={theme} onChange={setTheme} size="md" />
      </div>
      <p className="text-xs text-gray-500 mb-5">{t('admin:siteSettings.email.brandColorsDesc')}</p>

      {GROUPS.map((group, i) => (
        <div key={group.key} className={i < GROUPS.length - 1 ? 'mb-5' : undefined}>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
            {t(`admin:ui.siteSettingsManager.${group.key}`, group.label)}
          </p>
          <div className={`grid grid-cols-1 ${group.grid} gap-3`}>
            {group.colors.map(([labelKey, field]) => (
              <SettingsColorField key={field} label={t(`admin:siteSettings.email.${labelKey}`)} parent={parent} field={field} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default EmailBrandColors;
