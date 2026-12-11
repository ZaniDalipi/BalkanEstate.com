import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { GLASS_INSET } from './glassStyles';
import { COUNTRY_FINANCING, usableStatistics, type FinancingCountry } from '../../domain/countries';

/**
 * Country context only: no market rate is shown until one is verified, and
 * the currency stays EUR whatever the country.
 */
const CountryContext: React.FC<{ country: FinancingCountry | null; today: string }> = ({ country, today }) => {
  const { t } = useTranslation('calculators');
  if (!country) return null;
  const info = COUNTRY_FINANCING[country];
  const stats = usableStatistics(info, today);
  return (
    <aside className={`${GLASS_INSET} flex gap-3 p-3.5 text-xs leading-relaxed text-neutral-700`}>
      <SoftIcon name="globe" className="h-7 w-7 flex-shrink-0" />
      <div className="min-w-0 space-y-1.5">
      {stats.length === 0 && (
        <p>{t('financing.country.noRates', { defaultValue: 'BalkanEstate does not show a market interest rate for this country yet. Enter the annual interest rate offered by your bank.' })}</p>
      )}
      {info.localCurrency !== 'EUR' && (
        <p>{t('financing.country.currency', { currency: info.localCurrency, defaultValue: 'All amounts are shown in euros for easier comparison. Your bank may issue or collect repayments in another currency, such as {{currency}}.' })}</p>
      )}
      <p>
        {t('financing.country.source', { defaultValue: 'Official statistics:' })}{' '}
        <a href={info.centralBank.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-2">
          {info.centralBank.institution}
        </a>
      </p>
      </div>
    </aside>
  );
};

export default CountryContext;
