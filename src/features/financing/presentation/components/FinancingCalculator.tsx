import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import PriceField from './inputs/PriceField';
import DownPaymentField from './inputs/DownPaymentField';
import TermField from './inputs/TermField';
import RateField from './inputs/RateField';
import FinancingResults from './results/FinancingResults';
import FinancingOptions from './advanced/FinancingOptions';
import ScenarioActions from './ScenarioActions';
import CountryContext from './CountryContext';
import FinancingDisclaimer from './FinancingDisclaimer';
import GlassWash from './GlassWash';
import { GLASS_SHELL, ICON_TILE } from './glassStyles';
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
    <section aria-labelledby="financing-title" className={`@container ${GLASS_SHELL} space-y-7 p-4 sm:p-6`}>
      <GlassWash />
      <header className="flex items-center gap-3.5">
        <span aria-hidden="true" className={`${ICON_TILE} h-14 w-14`}><SoftIcon name="calculator" className="h-9 w-9" /></span>
        <div className="min-w-0">
          <h2 id="financing-title" className="text-xl font-bold leading-tight tracking-tight text-neutral-900">{t('financing.title', { defaultValue: 'Home Financing Calculator' })}</h2>
          <p className="mt-0.5 text-sm text-neutral-600">{t('financing.subtitle', { defaultValue: 'Understand the real cost of your future home.' })}</p>
        </div>
      </header>
      <div className={wide ? 'grid grid-cols-1 gap-7 @4xl:grid-cols-2 @4xl:gap-8' : 'space-y-7'}>
        <form className="space-y-6" onSubmit={(e) => e.preventDefault()} aria-label={t('financing.inputs', { defaultValue: 'Your financing details' })}>
          <PriceField value={form.values.price} onChange={(price) => form.set({ price })} error={form.validation.ok === false ? form.validation.errors.price : undefined} source={priceSource} fmt={fmt} />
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
