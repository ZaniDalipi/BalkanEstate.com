import React from 'react';
import { useTranslation } from 'react-i18next';

/** General information, not legal or tax advice. */
const GuidesDisclaimer: React.FC = () => {
  const { t } = useTranslation(['common']);
  return (
    <aside className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-medium">{t('common:guides.disclaimerTitle', 'General information, not legal or tax advice')}</p>
      <p className="mt-1">
        {t(
          'common:guides.disclaimer',
          'These guides are prepared by BalkanEstateAI and summarise how purchases usually work. Rules, rates and thresholds change and often depend on your nationality and the municipality. Confirm the current position with a licensed local lawyer or notary and the official registry listed in each guide before you commit to a purchase.',
        )}
      </p>
    </aside>
  );
};

export default GuidesDisclaimer;
