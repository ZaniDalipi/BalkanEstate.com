import React from 'react';
import { useTranslation } from 'react-i18next';

/** Said above the list when a link opens a saved search this account does not have. */
const LinkedSearchMissing: React.FC = () => {
  const { t } = useTranslation(['saved']);
  return (
    <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
      <p className="font-semibold">{t('linked.missingTitle', "We couldn't find that saved search")}</p>
      <p className="mt-1 text-sm">
        {t('linked.missingText', 'It may have been deleted, or saved with another account.')}
      </p>
    </div>
  );
};

export default LinkedSearchMissing;
