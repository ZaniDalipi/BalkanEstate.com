import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  languages?: string[];
}

/** The languages the agent speaks. */
const LanguagesList: React.FC<Props> = ({ languages }) => {
  const { t } = useTranslation(['agents']);
  if (!languages || languages.length === 0) return null;
  return (
    <div>
        <h3 className="text-xl font-bold text-gray-900 mb-4">{t('profilePage.languages.title')}</h3>
        <div className="flex flex-wrap gap-2">
            {languages.map((lang) => (
                <span key={lang} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-medium border border-blue-200">
                    {lang}
                </span>
            ))}
        </div>
    </div>
  );
};

export default LanguagesList;
