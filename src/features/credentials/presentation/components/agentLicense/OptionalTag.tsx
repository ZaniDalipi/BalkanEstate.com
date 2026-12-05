import React from 'react';
import { useTranslation } from 'react-i18next';

/** "Optional", inside the right end of a field. */
const OptionalTag: React.FC = () => {
  const { t } = useTranslation(['modals']);
  return (
    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-gray-300 pointer-events-none">
      {t('modals:agentLicense.optional')}
    </span>
  );
};

export default OptionalTag;
