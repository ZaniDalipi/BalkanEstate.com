import React from 'react';
import { useTranslation } from 'react-i18next';
import type { LocationPrecision } from '../../../domain/valuationV2Types';
import { SEGMENT_ON, SEGMENT_OFF, SEGMENT_OPTION, SEGMENT_TRACK } from '../styles';

const PRECISIONS: LocationPrecision[] = ['exact', 'street', 'neighbourhood', 'city'];
const FALLBACK: Record<LocationPrecision, string> = {
  exact: 'Exact building', street: 'Street', neighbourhood: 'Neighbourhood', city: 'City only',
};

/** How precise the location is, and what that does to the estimate. */
export const PrecisionNote: React.FC<{ value: LocationPrecision; pinned: boolean; onChange: (p: LocationPrecision) => void }> = ({ value, pinned, onChange }) => {
  const { t } = useTranslation('valuation');
  const options = pinned ? PRECISIONS : (['neighbourhood', 'city'] as LocationPrecision[]);
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-neutral-800">{t('v2.location.precision', 'How precise is this location?')}</legend>
      <div className={`grid gap-1 ${options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'} ${SEGMENT_TRACK}`}>
        {options.map((p) => (
          <button key={p} type="button" aria-pressed={value === p} onClick={() => onChange(p)} className={`${SEGMENT_OPTION} ${value === p ? SEGMENT_ON : SEGMENT_OFF}`}>
            {t(`v2.precision.${p}`, FALLBACK[p])}
          </button>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-neutral-600">
        {t('v2.location.precisionHelp', 'A precise location lets us compare with the closest similar homes. A less precise one widens the search area, so the estimate range will usually be wider.')}
      </p>
    </fieldset>
  );
};
