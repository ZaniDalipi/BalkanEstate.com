import React from 'react';
import { useTranslation } from 'react-i18next';
import { SpecIllustration } from '@/src/shared/illustrations';
import { ATTRIBUTE_DISPLAY } from '@/src/shared/property/attributeDisplay';
import type { AttributeEntry } from '@/src/shared/property/typeAttributes';
import { useAttributeText } from './useAttributeText';

/**
 * The tint behind each headline stat. A stat with no entry falls back to a
 * neutral tone, so adding a stat to a type never leaves a blank tile.
 */
const HEADLINE_STAT_TONES: Record<string, string> = {
  beds: 'bg-blue-50 hover:bg-blue-100',
  baths: 'bg-cyan-50 hover:bg-cyan-100',
  livingRooms: 'bg-violet-50 hover:bg-violet-100',
  parking: 'bg-amber-50 hover:bg-amber-100',
  offices: 'bg-rose-50 hover:bg-rose-100',
  openPlanArea: 'bg-sky-50 hover:bg-sky-100',
};

/**
 * The stats a listing of this type leads with — bedrooms and bathrooms on a
 * home, offices and open-plan area on business premises, spaces on a garage —
 * plus the area, which hides rather than print a "0 m²" nobody measured.
 */
export const HeadlineStats: React.FC<{ stats: AttributeEntry[]; sqft: number }> = ({ stats, sqft }) => {
  const { t } = useTranslation(['property', 'agents']);
  const valueText = useAttributeText();

  return (
    <div className="mt-6 grid gap-3 border-t border-neutral-200 pt-5 grid-cols-2 sm:grid-cols-4">
      {stats.map(({ attribute, value }) => {
        const display = ATTRIBUTE_DISPLAY[attribute];
        return (
          <div key={attribute} className={`flex items-center gap-2 p-2.5 pr-3 rounded-2xl transition-colors cursor-default group ${HEADLINE_STAT_TONES[attribute] ?? 'bg-slate-50 hover:bg-slate-100'}`}>
            <SpecIllustration
              name={display.illustration}
              className="w-16 h-[3.25rem] flex-shrink-0 transition-transform"
            />
            <div className="min-w-0">
              <p className="text-xl font-bold text-neutral-900 leading-none truncate">{valueText(attribute, value)}</p>
              <p className="text-xs text-neutral-500 mt-0.5 truncate">{t(display.key, display.fallback)}</p>
            </div>
          </div>
        );
      })}

      {sqft > 0 && (
        <div className="flex items-center gap-2 p-2.5 pr-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-default group">
          <SpecIllustration
            name="area"
            className="w-16 h-[3.25rem] flex-shrink-0 transition-transform"
          />
          <div>
            <p className="text-xl font-bold text-neutral-900 leading-none">{sqft}</p>
            <p className="text-xs text-neutral-500 mt-0.5">m²</p>
          </div>
        </div>
      )}
    </div>
  );
};
