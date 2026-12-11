import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import TermComparisonPanel from './TermComparisonPanel';
import RateStructurePanel from './RateStructurePanel';
import StressTestPanel from './StressTestPanel';
import AffordabilityPanel from './AffordabilityPanel';
import ExpensesPanel from './ExpensesPanel';
import EarlyRepaymentPanel from './EarlyRepaymentPanel';
import AmortizationPanel from './AmortizationPanel';
import OfferComparisonPanel from './OfferComparisonPanel';
import AprcPanel from './AprcPanel';
import { OPTION_TEXT, type OptionId } from './optionText';
import type { PanelProps } from './panelTypes';
import type { FinancingEvent } from '../../hooks/useFinancingAnalytics';
import { GLASS_CARD, ICON_TILE } from '../glassStyles';

const OPTIONS: Array<{ id: OptionId; icon: SoftIconName; Panel: React.FC<PanelProps>; event?: FinancingEvent }> = [
  { id: 'compare', icon: 'clock', Panel: TermComparisonPanel, event: 'mortgage_term_compared' },
  { id: 'afford', icon: 'scales', Panel: AffordabilityPanel },
  { id: 'structure', icon: 'sliders', Panel: RateStructurePanel, event: 'mortgage_interest_scenario_used' },
  { id: 'stress', icon: 'trendUp', Panel: StressTestPanel, event: 'mortgage_interest_scenario_used' },
  { id: 'costs', icon: 'clipboard', Panel: ExpensesPanel },
  { id: 'early', icon: 'rocket', Panel: EarlyRepaymentPanel, event: 'mortgage_early_repayment_used' },
  { id: 'offers', icon: 'docCheck', Panel: OfferComparisonPanel, event: 'mortgage_offer_comparison_used' },
  { id: 'schedule', icon: 'calendar', Panel: AmortizationPanel, event: 'mortgage_amortization_viewed' },
  { id: 'aprc', icon: 'info', Panel: AprcPanel },
];

/** Progressive disclosure: every advanced tool stays closed until asked for. */
const FinancingOptions: React.FC<PanelProps & { track: (e: FinancingEvent) => void }> = ({ track, ...props }) => {
  const { t } = useTranslation('calculators');
  const [open, setOpen] = useState<OptionId | null>(null);
  const toggle = (id: OptionId, event?: FinancingEvent) => {
    const next = open === id ? null : id;
    setOpen(next);
    if (next) {
      track('mortgage_advanced_opened');
      if (event) track(event);
    }
  };
  return (
    <section aria-labelledby="financing-options-title" className="space-y-3">
      <h3 id="financing-options-title" className="px-1 text-lg font-bold tracking-tight text-neutral-900">
        {t('financing.options.title', { defaultValue: 'Explore financing options' })}
      </h3>
      <ul className={`${GLASS_CARD} divide-y divide-slate-900/[0.06] overflow-hidden`}>
        {OPTIONS.map(({ id, icon, Panel, event }) => {
          const isOpen = open === id;
          return (
            <li key={id} className={isOpen ? 'bg-white/50' : undefined}>
              <button
                type="button"
                id={`financing-opt-${id}`}
                aria-expanded={isOpen}
                aria-controls={`financing-panel-${id}`}
                onClick={() => toggle(id, event)}
                className="flex w-full min-h-[64px] items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-white/60 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
              >
                <span aria-hidden="true" className={`${ICON_TILE} h-12 w-12`}><SoftIcon name={icon} className="h-8 w-8" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-snug text-neutral-900">{t(`financing.options.${id}.title`, { defaultValue: OPTION_TEXT[id].title })}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-neutral-600">{t(`financing.options.${id}.subtitle`, { defaultValue: OPTION_TEXT[id].subtitle })}</span>
                </span>
                <ChevronDown aria-hidden="true" className={`h-5 w-5 flex-shrink-0 text-neutral-400 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div id={`financing-panel-${id}`} role="region" aria-labelledby={`financing-opt-${id}`} className="px-3.5 pb-5 pt-1">
                  <Panel {...props} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default FinancingOptions;
