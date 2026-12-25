import React from 'react';
import { useTranslation } from 'react-i18next';
import { FEATURED_DURATIONS, type FeaturedDuration, type FeaturedPlanOption } from '../../../../domain/featuredDurations';

/** The four durations with their price, label and badge; the chosen one is marked. */
export const DurationPicker: React.FC<{ options: Record<number, FeaturedPlanOption>; selected: FeaturedDuration; onSelect: (days: FeaturedDuration) => void }> = ({ options, selected, onSelect }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="mb-6">
      <h4 className="font-semibold text-neutral-800 mb-3">{t('agencies:featuredDialog.chooseDuration', 'Choose Duration')}</h4>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {FEATURED_DURATIONS.map((days) => {
          const opt = options[days];
          const isSelected = selected === days;
          return (
            <button
              key={days}
              onClick={() => onSelect(days)}
              className={`p-4 rounded-lg border-2 transition-all relative ${
                            isSelected
                              ? 'border-primary bg-purple-50 shadow-md'
                              : opt.highlighted
                                ? 'border-green-300 hover:border-green-400 bg-green-50/30'
                                : 'border-gray-200 hover:border-gray-300'
                          }`}
            >
              {opt.badge && (
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                  {opt.badge}
                </span>
              )}
              <div className="text-center">
                <p className="text-sm text-neutral-500">{opt.label}</p>
                <p className="text-xl font-bold text-neutral-800 mt-1">
                  €{opt.price.toFixed(2)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
