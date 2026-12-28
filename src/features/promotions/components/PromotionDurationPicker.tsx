import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { choicesWithin, LONGEST_PROMOTION_DAYS, PROMOTION_DAYS } from '../domain/promotionDays';
import type { PromotionDuration, ExtensionTierStyle } from './usePromotionSelector';

// === Types ===

interface PricingEntry {
  tierId: string;
  duration: number;
  price: number;
}

export interface PromotionDurationPickerProps {
  selectedDuration: PromotionDuration;
  onDurationChange: (duration: PromotionDuration) => void;
  pricing: PricingEntry[];
  tierToUse: string | null | undefined;
  isExtension: boolean;
  /** How many days can be added at most. */
  possibleDays: number;
  extStyle: ExtensionTierStyle;
}

// === Component ===

const PromotionDurationPicker: React.FC<PromotionDurationPickerProps> = ({
  selectedDuration,
  onDurationChange,
  pricing,
  tierToUse,
  isExtension,
  possibleDays,
  extStyle,
}) => {
  const { t } = useTranslation(['common']);
  const possible = choicesWithin(possibleDays);

  return (
    <div className={`bg-white rounded-xl border ${isExtension ? extStyle.border : 'border-gray-200'} p-5 mb-4 shadow-sm`}>
      <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <SoftIcon name="clock" className="w-8 h-8 flex-shrink-0" />
        {isExtension
          ? t('common:promotions.chooseExtensionDuration', 'Choose Extension Duration')
          : t('common:promotions.selectDuration', 'Select Duration')}
      </h3>
      {possible.length < PROMOTION_DAYS.length && (
        <p className="mb-4 text-sm text-gray-600">
          {t('common:promotions.tooLong', { defaultValue: 'A promotion can run at most {{longest}} days from today. Days you can still add: {{possible}}.', longest: LONGEST_PROMOTION_DAYS, possible: possibleDays })}
        </p>
      )}
      <div className="grid grid-cols-3 gap-3">
        {PROMOTION_DAYS.map((duration) => {
          const isPossible = possible.includes(duration);
          const isSelected = isPossible && selectedDuration === duration;
          const pricingEntry = pricing.find(
            (p) => p.tierId === tierToUse && p.duration === duration
          );

          // Dynamic border and background colors based on tier for extension mode
          const durationStyle = isExtension && isSelected
            ? `${extStyle.selectedBorder} ${extStyle.selectedBg} shadow-md`
            : isSelected
              ? 'border-primary bg-primary/10 shadow-md'
              : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50';

          return (
            <button
              key={duration}
              type="button"
              disabled={!isPossible}
              aria-pressed={isSelected}
              onClick={() => onDurationChange(duration)}
              className={`p-3 rounded-xl border-2 transition-all text-sm ${durationStyle} text-gray-900 disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <div className="font-bold">{duration} {t('common:promotions.days', 'days')}</div>
              <div className={`text-xs font-semibold mt-1 ${
                isSelected
                  ? isExtension ? extStyle.text : 'text-primary'
                  : 'text-gray-500'
              }`}>
                €{pricingEntry?.price || 0}
              </div>
              {isExtension && isSelected && (
                <div className="text-[10px] text-gray-400 mt-1">
                  +{duration} {t('common:promotions.days', 'days')}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PromotionDurationPicker;
