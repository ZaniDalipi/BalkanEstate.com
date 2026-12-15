import React from 'react';
import { useTranslation } from 'react-i18next';

/** "Link copied", under the header, after sharing without a share sheet. */
const LinkCopiedToast: React.FC = () => {
  const { t } = useTranslation('property');
  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-50 bg-neutral-800 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium animate-fade-in" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 5rem)' }}>
      {t('property:toast.linkCopied')}
    </div>
  );
};

export default LinkCopiedToast;
