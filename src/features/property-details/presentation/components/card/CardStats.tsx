import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { attributeEntries, statsForType, type TypeAttribute } from '@/shared/property/typeAttributes';
import { ATTRIBUTE_DISPLAY, PARKING_TYPE_FALLBACKS, isParkingTypeValue } from '@/shared/property/attributeDisplay';
import { SpecIllustration } from '@/src/shared/illustrations';

/**
 * Column counts as literal classes: Tailwind scans source text, so an
 * interpolated `grid-cols-${n}` is never generated and the grid collapses.
 */
const STAT_GRID_COLUMNS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' };

/**
 * The stats a card leads with, chosen by the listing's type (bedrooms on a home, offices
 * on business premises, spaces on a garage) and only those with a value; then the area,
 * the one measure every listing has, unless none was given.
 */
const CardStats: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property', 'common']);
  const stats = useMemo(() => {
    const wanted = statsForType(property?.propertyType).filter((stat) => stat !== 'sqft');
    return attributeEntries(property as unknown as Record<string, unknown>, wanted as readonly TypeAttribute[]);
  }, [property]);
  const area = property.sqft ?? 0;

  return (
    <div className={`property-card__stats grid gap-1.5 mb-2.5 ${STAT_GRID_COLUMNS[stats.length + 1] ?? 'grid-cols-4'}`}>
      {stats.map(({ attribute, value }) => {
        const display = ATTRIBUTE_DISPLAY[attribute];
        const label = t(display.key, display.fallback);
        const shown = isParkingTypeValue(value) ? t(`property:details.parkingTypes.${value}`, PARKING_TYPE_FALLBACKS[value]) : value;
        return (
          <div
            key={attribute}
            className="group relative flex flex-col items-center justify-center text-center py-2 px-0.5 rounded-xl bg-white border border-neutral-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-[box-shadow,border-color] duration-200"
            aria-label={`${shown} ${label}`}
          >
            <div className="property-card__stat-glow absolute inset-0 rounded-xl bg-gradient-to-br from-blue-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out" />
            <SpecIllustration name={display.illustration} className="w-8 h-7 mb-0.5 relative z-10" />
            <span className="font-bold text-sm text-neutral-800 leading-none relative z-10 tabular-nums">{shown}</span>
            <span className="mt-0.5 font-medium text-[9px] leading-tight text-neutral-500 relative z-10">{label}</span>
          </div>
        );
      })}

      {area > 0 && (
        <div
          className="group relative flex flex-col items-center justify-center text-center py-2 px-0.5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200/60 shadow-sm hover:shadow-md hover:border-blue-300/70 transition-[box-shadow,border-color] duration-200"
          aria-label={`${area} ${t('common:sqm')}`}
        >
          <div className="property-card__stat-glow absolute inset-0 rounded-xl bg-gradient-to-br from-blue-100/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out" />
          <SpecIllustration name="area" className="w-8 h-7 mb-0.5 relative z-10" />
          <span className="font-bold text-sm text-blue-600 leading-none relative z-10 tabular-nums">{area}</span>
          <span className="mt-0.5 font-medium text-[9px] leading-tight text-blue-500/80 relative z-10">{t('common:sqm')}</span>
        </div>
      )}
    </div>
  );
};

export default CardStats;
