import React from 'react';
import { useTranslation } from 'react-i18next';

/** A settings tab's title and description (`admin:siteSettings.<section>.title|description`). */
export const SettingsTabHeading: React.FC<{ section: string }> = ({ section }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-1">{t(`admin:siteSettings.${section}.title`)}</h2>
      <p className="text-sm text-gray-500">{t(`admin:siteSettings.${section}.description`)}</p>
    </div>
  );
};
