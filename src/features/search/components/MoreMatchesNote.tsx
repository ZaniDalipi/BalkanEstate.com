import React from 'react';
import { useTranslation } from 'react-i18next';

/** Closes a list that holds only the first of its matches, and says how to reach the rest. */
const MoreMatchesNote: React.FC<{ shown: number; total: number }> = ({ shown, total }) => {
  const { t, i18n } = useTranslation(['search']);
  if (total <= shown) return null;
  const number = new Intl.NumberFormat(i18n.language);

  return (
    <p className="mt-6 px-4 text-center text-sm text-neutral-500">
      {t('search:results.firstOfMany', {
        shown: number.format(shown),
        total: number.format(total),
        defaultValue: 'These are the first {{shown}} of {{total}}. Zoom in on the map or add a filter to see the rest.',
      })}
    </p>
  );
};

export default MoreMatchesNote;
