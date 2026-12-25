import React from 'react';
import { useTranslation } from 'react-i18next';
import { PROPERTY_TYPE_COLORS } from './markerAppearance';

/**
 * Legend Component
 *
 * Shows color legend for different property types and promotion tiers.
 * Supports night mode styling for dark map theme.
 */
interface LegendProps {
  isNightMode?: boolean;
}

export const Legend: React.FC<LegendProps> = ({ isNightMode = false }) => {
  const { t } = useTranslation(['property']);

  return (
    <div
      className="px-4 py-3 rounded-2xl shadow-md border border-white/30"
      style={{
        background: isNightMode ? 'rgba(30, 41, 59, 0.9)' : 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(16px) saturate(180%)',
        WebkitBackdropFilter: 'blur(16px) saturate(180%)',
      }}
    >
      {/* Property Types - Single column for clarity */}
      <div className="flex flex-col gap-2">
        {Object.entries(PROPERTY_TYPE_COLORS).map(([type, color]) => (
          <div key={type} className="flex items-center gap-2.5">
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: color }}
            />
            <span className={`text-xs font-medium whitespace-nowrap ${isNightMode ? 'text-slate-200' : 'text-neutral-700'}`}>
              {t(`map.propertyTypes.${type}`)}
            </span>
          </div>
        ))}

        {/* Urgent Badge indicator */}
        <div className="flex items-center gap-2.5 pt-1 mt-1 border-t border-neutral-200/50">
          <span
            className="w-3 h-3 rounded-full flex-shrink-0 "
            style={{ backgroundColor: '#EF4444', boxShadow: '0 0 6px rgba(239, 68, 68, 0.6)' }}
          />
          <span className={`text-xs font-medium whitespace-nowrap ${isNightMode ? 'text-slate-200' : 'text-neutral-700'}`}>
            {t('map.propertyTypes.urgent', 'Urgent')}
          </span>
        </div>
      </div>
    </div>
  );
};
