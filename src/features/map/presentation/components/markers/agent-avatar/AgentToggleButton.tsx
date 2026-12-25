import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgentTierConfig } from './tierConfig';

/** The round button: the count, the tier mark and, on hover, a tooltip. */
export const AgentToggleButton: React.FC<{ tierConfig: AgentTierConfig; count: number; isExpanded: boolean; showPanel: boolean; showHint: boolean; onHover: (expanded: boolean) => void; onToggle: () => void }> = ({ tierConfig, count, isExpanded, showPanel, showHint, onHover, onToggle }) => {
  const { t } = useTranslation(['property']);
  return (
    <button
      onClick={onToggle}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={`relative transition-all duration-300 ${isExpanded ? 'scale-110' : 'scale-100'}`}
    >
      {/* Outer glow ring */}
      <div
        className="absolute -inset-1 rounded-full opacity-30 blur-sm"
        style={{ backgroundColor: tierConfig.color }}
      />

      {/* Pulsing ring */}
      <div
        className="absolute -inset-0.5 rounded-full  opacity-40"
        style={{
          background: `linear-gradient(135deg, ${tierConfig.color}, transparent)`,
        }}
      />

      {/* Main button container */}
      <div
        className="relative w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center overflow-visible"
        style={{
          background: 'linear-gradient(145deg, #ffffff, #f0f0f0)',
          boxShadow: `0 4px 15px rgba(0,0,0,0.15), 0 2px 6px ${tierConfig.color}40, inset 0 1px 0 rgba(255,255,255,0.8)`,
          border: `2.5px solid ${tierConfig.color}`,
        }}
      >
        {/* House icon */}
        <SoftIcon name="home" className="w-8 h-8 md:w-9 md:h-9" />
      </div>

      {/* Count badge - bottom right */}
      <div
        className="absolute -bottom-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full flex items-center justify-center shadow-lg"
        style={{
          background: 'linear-gradient(135deg, #ef4444, #dc2626)',
          border: '2px solid white',
        }}
      >
        <span className="text-white text-[10px] font-bold">{count}</span>
      </div>

      {/* Sparkle/star indicator - top right */}
      <div
        className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center shadow-md"
        style={{
          background: `linear-gradient(135deg, ${tierConfig.color}, ${tierConfig.color}dd)`,
          border: '1.5px solid white',
        }}
      >
        <SoftIcon name={tierConfig.icon} className="w-4 h-4" />
      </div>

      {/* Tooltip on hover - hidden on mobile */}
      {isExpanded && !showPanel && !showHint && (
        <div className="hidden lg:block absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-gray-900/95 backdrop-blur-sm text-white text-[10px] px-2.5 py-1.5 rounded-lg whitespace-nowrap animate-fade-in shadow-md">
          <span className="font-semibold">{count}</span> {t('property:map.promotedListings')}
          <div className="absolute left-full top-1/2 -translate-y-1/2 border-4 border-transparent border-l-gray-900" />
        </div>
      )}
    </button>
  );
};
