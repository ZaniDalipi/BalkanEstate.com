import React from 'react';
import { CheckIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { planIconName } from '../shared/planIcon';
import { agencyColorPreset } from '../../../domain/agencyPlanColors';
import type { AgencyDuration, PromotionPlan } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

interface Props {
  t: PricingT;
  plan: PromotionPlan;
  durations: { value: AgencyDuration; label: string }[];
  selectedDuration: AgencyDuration;
  onSelectDuration: (d: AgencyDuration) => void;
  priceOf: (tier: string, duration: number) => number;
  onFeature: (tier: string) => void;
}

/** One agency featuring plan: features, a price per duration and "Get Featured". */
const AgencyPlanCard: React.FC<Props> = ({ t, plan, durations, selectedDuration, onSelectDuration, priceOf, onFeature }) => {
  const colors = agencyColorPreset(plan.cardStyle);
  const price = priceOf(plan.tier, selectedDuration);
  return (
    <div
      className={`relative rounded-2xl p-8 ${colors.gradient} border-2 ${
        plan.highlighted ? colors.borderHighlighted : colors.border
      } shadow-md flex flex-col`}
    >
      {plan.badge && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <span className={`inline-flex items-center gap-1.5 ${colors.badge} text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg`}>
            {plan.badge.toUpperCase()}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-6 pt-4 flex-grow">
        <div className="flex items-center gap-4">
          <SoftIcon name={planIconName(plan.icon, 'building')} className="w-14 h-14 flex-shrink-0" />
          <div>
            <h4 className="text-2xl font-bold text-gray-900">{plan.name}</h4>
            {plan.description && (
              <p className="text-sm text-gray-600">{plan.description}</p>
            )}
          </div>
        </div>

        {plan.features.length > 0 && (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {plan.features.map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-gray-700">
                <div className={`w-5 h-5 rounded-full ${colors.checkBg} flex items-center justify-center flex-shrink-0`}>
                  <CheckIcon className={`w-3 h-3 ${colors.checkText}`} />
                </div>
                {feature}
              </li>
            ))}
          </ul>
        )}

        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">{t('pricing:agency.selectDuration', 'Select duration:')}</p>
          <div className="grid grid-cols-4 gap-2">
            {durations.map((opt) => {
              const isSelected = selectedDuration === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => onSelectDuration(opt.value)}
                  className={`relative flex flex-col items-center py-3 px-2 rounded-xl border-2 transition-all ${
                    isSelected
                      ? `${colors.selectedBorder} ${colors.selectedBg} shadow-md ring-2 ${colors.selectedRing}`
                      : `border-gray-200 bg-white hover:${colors.border} hover:bg-opacity-50`
                  }`}
                >
                  {opt.value === 90 && (
                    <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] font-bold ${colors.badge} text-white px-2 py-0.5 rounded-full whitespace-nowrap`}>
                      {t('pricing:agencyDuration.bestValue', 'BEST VALUE')}
                    </span>
                  )}
                  <span className={`text-xs font-medium ${isSelected ? colors.selectedText : 'text-gray-500'}`}>
                    {opt.label}
                  </span>
                  <span className={`text-lg font-extrabold mt-1 ${isSelected ? colors.selectedPrice : 'text-gray-900'}`}>
                    €{priceOf(plan.tier, opt.value).toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={() => onFeature(plan.tier)}
          className={`w-full py-3.5 rounded-xl font-bold text-white ${colors.button} transition-all shadow-lg text-lg mt-auto`}
        >
          {t('pricing:buttons.getFeatured', 'Get Featured')} — €{price.toFixed(2)}
        </button>
      </div>
    </div>
  );
};

export default AgencyPlanCard;
