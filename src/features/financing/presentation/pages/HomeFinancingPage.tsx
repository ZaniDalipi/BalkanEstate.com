import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import Footer from '@/src/shared/components/layout/Footer';
import { SEO } from '@/src/shared/components/seo';
import FinancingCalculator from '../components/FinancingCalculator';
import CountrySelect from '../components/CountrySelect';
import { fromShareParams } from '../../domain/shareParams';
import type { FinancingCountry } from '../../domain/countries';

/** Standalone calculator at /mortgage-calculator. A shared link pre-fills it. */
const HomeFinancingPage: React.FC = () => {
  const { t } = useTranslation('calculators');
  const [params] = useSearchParams();
  const scenario = useMemo(() => fromShareParams(params), [params]);
  const [country, setCountry] = useState<FinancingCountry | null>(null);
  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white">
      <SEO
        title={t('seo.mortgageTitle', { defaultValue: 'Mortgage Calculator' })}
        description={t('seo.mortgageDescription', { defaultValue: 'Estimate monthly mortgage repayments and total interest for a property purchase in the Balkans, and compare renting with buying.' })}
      />
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="sr-only">{t('financing.title', { defaultValue: 'Home Financing Calculator' })}</h1>
        <CountrySelect value={country} onChange={setCountry} />
        <FinancingCalculator
          priceSource={{ kind: 'needsInput', reason: 'none' }}
          country={country}
          surface="standalone"
          layout="wide"
          initialScenario={scenario ?? { price: 132000, downPct: 20, years: 25, ratePct: 3.2 }}
        />
      </main>
      <Footer />
    </div>
  );
};

export default HomeFinancingPage;
