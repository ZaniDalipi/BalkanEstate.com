import React from 'react';
import { useTranslation } from 'react-i18next';
import { Home } from 'lucide-react';
import PriceField from './inputs/PriceField';
import DownPaymentField from './inputs/DownPaymentField';
import TermField from './inputs/TermField';
import RateField from './inputs/RateField';
import FinancingResults from './results/FinancingResults';
import FinancingOptions from './advanced/FinancingOptions';
import ScenarioActions from './ScenarioActions';
import CountryContext from './CountryContext';
import FinancingDisclaimer from './FinancingDisclaimer';
import { useEurFormat } from '../hooks/useEurFormat';
import { useFinancingForm } from '../hooks/useFinancingForm';
import { useAdvancedSettings } from '../hooks/useAdvancedSettings';
import { useFinancingModel } from '../hooks/useFinancingModel';
import { useFinancingAnalytics } from '../hooks/useFinancingAnalytics';
import type { PriceSource } from '../../domain/priceSource';
import type { FinancingCountry } from '../../domain/countries';
import type { ShareableScenario } from '../../domain/shareParams';

export interface FinancingCalculatorProps {
  priceSource: PriceSource;
  country: FinancingCountry | null;
  surface: 'listing' | 'standalone';
  /** "wide" puts inputs and results side by side on large screens. */
  layout?: 'compact' | 'wide';
  initialScenario?: ShareableScenario | null;
}

/**
 * Home financing calculator. Everything is calculated on the device; nothing
 * typed here is sent to the server. Remount it (key) for a different property.
 */
const FinancingCalculator: React.FC<FinancingCalculatorProps> = ({ priceSource, country, surface, layout = 'compact', initialScenario }) => {
  const { t } = useTranslation('calculators');
  const fmt = useEurFormat();
  const form = useFinancingForm({ price: priceSource.kind === 'listing' ? priceSource.eur : null, scenario: initialScenario }, fmt.num);
  const advanced = useAdvancedSettings();
  const model = useFinancingModel(form.validation, advanced);
  const track = useFinancingAnalytics(surface, country, model !== null);
  const wide = layout === 'wide';
  return (
    <section aria-labelledby="financing-title" className="rounded-3xl border border-neutral-200 bg-white/90 p-4 shadow-sm backdrop-blur sm:p-6 space-y-6">
      <header className="flex items-center gap-3">
        <span aria-hidden="true" className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Home className="h-6 w-6" /></span>
        <div className="min-w-0">
          <h2 id="financing-title" className="text-xl font-bold text-neutral-900">{t('financing.title', { defaultValue: 'Home Financing Calculator' })}</h2>
          <p className="text-sm text-neutral-700">{t('financing.subtitle', { defaultValue: 'Understand the real cost of your future home.' })}</p>
        </div>
      </header>
      <div className={wide ? 'grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8' : 'space-y-6'}>
        <form className="space-y-5" onSubmit={(e) => e.preventDefault()} aria-label={t('financing.inputs', { defaultValue: 'Your financing details' })}>
          <PriceField value={form.values.price} onChange={(price) => form.set({ price })} error={form.validation.ok === false ? form.validation.errors.price : undefined} source={priceSource} />
          <DownPaymentField form={form} fmt={fmt} result={model?.result ?? null} />
          <TermField form={form} />
          <RateField form={form} />
          <CountryContext country={country} today={new Date().toISOString().slice(0, 10)} />
        </form>
        <div className="space-y-6">
          <FinancingResults model={model} fmt={fmt} revision={form.revision} />
        </div>
      </div>
      {model && <FinancingOptions model={model} fmt={fmt} form={form} advanced={advanced} track={track} />}
      <ScenarioActions
        model={model}
        fmt={fmt}
        onReset={() => { form.reset(); advanced.reset(); }}
        onLoad={form.apply}
        onShared={() => track('mortgage_summary_shared')}
      />
      <FinancingDisclaimer />
    </section>
  );
};

export default FinancingCalculator;
