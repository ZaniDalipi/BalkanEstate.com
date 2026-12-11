import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, Calculator, ChevronDown, Euro, FileText, Info, Landmark, Percent, PiggyBank, TrendingUp } from 'lucide-react';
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

const OPTIONS: Array<{ id: OptionId; icon: React.ElementType; Panel: React.FC<PanelProps>; event?: FinancingEvent }> = [
  { id: 'compare', icon: ArrowLeftRight, Panel: TermComparisonPanel, event: 'mortgage_term_compared' },
  { id: 'afford', icon: Euro, Panel: AffordabilityPanel },
  { id: 'structure', icon: Percent, Panel: RateStructurePanel, event: 'mortgage_interest_scenario_used' },
  { id: 'stress', icon: TrendingUp, Panel: StressTestPanel, event: 'mortgage_interest_scenario_used' },
  { id: 'costs', icon: Calculator, Panel: ExpensesPanel },
  { id: 'early', icon: PiggyBank, Panel: EarlyRepaymentPanel, event: 'mortgage_early_repayment_used' },
  { id: 'offers', icon: Landmark, Panel: OfferComparisonPanel, event: 'mortgage_offer_comparison_used' },
  { id: 'schedule', icon: FileText, Panel: AmortizationPanel, event: 'mortgage_amortization_viewed' },
  { id: 'aprc', icon: Info, Panel: AprcPanel },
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
    <section aria-labelledby="financing-options-title" className="space-y-2">
      <h3 id="financing-options-title" className="text-lg font-bold text-neutral-900">
        {t('financing.options.title', { defaultValue: 'Explore financing options' })}
      </h3>
      <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white/80">
        {OPTIONS.map(({ id, icon: Icon, Panel, event }) => {
          const isOpen = open === id;
          return (
            <li key={id}>
              <button
                type="button"
                id={`financing-opt-${id}`}
                aria-expanded={isOpen}
                aria-controls={`financing-panel-${id}`}
                onClick={() => toggle(id, event)}
                className="flex w-full min-h-[56px] items-center gap-3 px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
              >
                <span aria-hidden="true" className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-neutral-900">{t(`financing.options.${id}.title`, { defaultValue: OPTION_TEXT[id].title })}</span>
                  <span className="block text-xs text-neutral-700">{t(`financing.options.${id}.subtitle`, { defaultValue: OPTION_TEXT[id].subtitle })}</span>
                </span>
                <ChevronDown aria-hidden="true" className={`h-5 w-5 flex-shrink-0 text-neutral-600 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div id={`financing-panel-${id}`} role="region" aria-labelledby={`financing-opt-${id}`} className="px-3 pb-4 pt-1">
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
