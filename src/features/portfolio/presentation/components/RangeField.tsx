import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { digitsOnly } from '@/src/shared/utils/validation';
import type { NumberRange } from '../../domain/numberRange';
import { useRangeDraft } from '../hooks/useRangeDraft';
import { FIELD, LABEL } from './filterStyles';

interface RangeFieldProps {
  label: string;
  unit: string;
  range: NumberRange;
  onChange: (range: NumberRange) => void;
}

const MAX_DIGITS = 9;

/** From and to, for a price or a size. */
const RangeField: React.FC<RangeFieldProps> = ({ label, unit, range, onChange }) => {
  const { t } = useTranslation(['property', 'search']);
  const id = useId();
  const draft = useRangeDraft(range, onChange);
  const end = (name: 'min' | 'max', placeholder: string) => (
    <div className="relative min-w-0 flex-1">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={draft[name]}
        onChange={(e) => draft.type({ [name]: digitsOnly(e.target.value, MAX_DIGITS) })}
        placeholder={placeholder}
        aria-label={`${label}: ${placeholder}`}
        aria-invalid={draft.backwards}
        aria-describedby={draft.backwards ? id : undefined}
        className={`${FIELD} pl-3 pr-8 ${draft.backwards ? 'border-red-400' : ''}`}
      />
      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">{unit}</span>
    </div>
  );

  return (
    <div role="group" aria-label={label} className="col-span-2 min-w-0">
      <span className={LABEL}>{label}</span>
      <div className="flex items-center gap-2">
        {end('min', t('search:filters.min', 'Min'))}
        <span aria-hidden="true" className="text-gray-400">–</span>
        {end('max', t('search:filters.max', 'Max'))}
      </div>
      {draft.backwards && <p id={id} role="alert" className="mt-1 text-sm text-red-700">{t('property:portfolio.rangeError', 'The maximum is lower than the minimum.')}</p>}
    </div>
  );
};

export default RangeField;
