import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppLink } from '@/src/app/router/AppLink';
import { paths } from '@/src/app/router/paths';
import type { CountryGuide } from '../../data/countryGuides';

/** A country's headline rules, linking to its guide. */
const GuideCard: React.FC<{ guide: CountryGuide }> = ({ guide }) => {
  const { t } = useTranslation(['common']);
  return (
    <AppLink
      to={paths.guide(guide.slug)}
      className="block h-full rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-primary-300 hover:shadow-md"
    >
      <div className="flex items-center gap-2 text-lg font-semibold text-neutral-900">
        <span aria-hidden="true">{guide.flag}</span>
        {t('common:guides.howToBuy', 'How to Buy Property in {{country}}', { country: guide.country })}
      </div>
      <dl className="mt-3 space-y-2 text-sm">
        <div>
          <dt className="font-medium text-neutral-500">{t('common:guides.foreignOwnership', 'Foreign Ownership')}</dt>
          <dd className="text-neutral-800">{guide.foreignBuy}</dd>
        </div>
        <div>
          <dt className="font-medium text-neutral-500">{t('common:guides.transferTax', 'Transfer Tax')}</dt>
          <dd className="text-neutral-800">{guide.transferTax}</dd>
        </div>
      </dl>
      <span className="mt-4 inline-block text-sm font-medium text-primary-700">
        {t('common:guides.readGuide', 'Read the guide →')}
      </span>
    </AppLink>
  );
};

export default GuideCard;
