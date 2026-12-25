import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HighlightedProperty } from '../../../context/HighlightedPropertiesContext';
import type { AgentTierConfig } from './tierConfig';

/** Prev and Next, with up to four dots and the count beyond them. */
export const AgentPanelNav: React.FC<{ properties: HighlightedProperty[]; currentFeaturedIndex: number; tierConfig: AgentTierConfig; isAnimating: boolean; onPrev: () => void; onNext: () => void }> = ({ properties, currentFeaturedIndex, tierConfig, isAnimating, onPrev, onNext }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="flex items-center justify-between gap-1">
      <button
        onClick={onPrev}
        disabled={isAnimating}
        className="flex items-center gap-0.5 px-1.5 sm:px-2 py-1 sm:py-1.5 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded-md transition-colors disabled:opacity-50 touch-manipulation min-h-[32px]"
      >
        <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        <span className="text-[10px] sm:text-xs font-medium">{t('property:map.popup.prev')}</span>
      </button>

      {/* Counter with dots */}
      <div className="flex items-center gap-0.5 sm:gap-1">
        {properties.slice(0, 4).map((_, idx) => (
          <div
            key={idx}
            className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full transition-all ${
                      idx === currentFeaturedIndex % 4
                        ? 'w-2 sm:w-3'
                        : 'bg-gray-300'
                    }`}
            style={{
              backgroundColor: idx === currentFeaturedIndex % 4 ? tierConfig.color : undefined
            }}
          />
        ))}
        {properties.length > 4 && (
          <span className="text-[8px] sm:text-[10px] text-gray-400 ml-0.5">
            +{properties.length - 4}
          </span>
        )}
      </div>

      <button
        onClick={onNext}
        disabled={isAnimating}
        className="flex items-center gap-0.5 px-1.5 sm:px-2 py-1 sm:py-1.5 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded-md transition-colors disabled:opacity-50 touch-manipulation min-h-[32px]"
      >
        <span className="text-[10px] sm:text-xs font-medium">{t('property:map.popup.next')}</span>
        <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
};
