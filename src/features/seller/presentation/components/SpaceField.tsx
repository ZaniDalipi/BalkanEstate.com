import React, { useId } from 'react';
import NumberInputWithSteppers from '@/components/shared/NumberInputWithSteppers';
import { FieldError } from '../../components/ListingFormHelpers';

export interface SpaceFieldProps {
  /** The question, e.g. "Terrace". */
  label: string;
  noneLabel: string;
  hasLabel: string;
  countLabel: string;
  areaLabel: string;
  count: number;
  area: number;
  maxCount: number;
  /** Called with the new count and area together, so one toggle is one change. */
  onChange: (next: { count: number; area: number }) => void;
  /** Turning the space on or off; owns the rule for what the values become. */
  onToggle: (on: boolean) => void;
  countError?: string;
  areaError?: string;
  anchorId?: string;
}

const choiceClasses = (selected: boolean) =>
  `min-h-[44px] flex-1 rounded-lg border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
    selected
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50'
  }`;

/**
 * A space that comes with the listing — balcony, terrace, basement, parking.
 *
 * "None" is an answer, not a zero left in a stepper: the seller says whether
 * there is one, and only then how many there are and how big they are in m².
 */
export const SpaceField: React.FC<SpaceFieldProps> = ({
  label, noneLabel, hasLabel, countLabel, areaLabel,
  count, area, maxCount, onChange, onToggle, countError, areaError, anchorId,
}) => {
  const labelId = useId();
  const present = count > 0;

  return (
    <div id={anchorId} className="min-w-0 rounded-xl border border-gray-200 p-3">
      <span id={labelId} className="block text-sm font-medium text-gray-700 mb-2">{label}</span>
      <div role="radiogroup" aria-labelledby={labelId} className="flex gap-2">
        <button type="button" role="radio" aria-checked={!present} className={choiceClasses(!present)} onClick={() => onToggle(false)}>
          {noneLabel}
        </button>
        <button type="button" role="radio" aria-checked={present} className={choiceClasses(present)} onClick={() => onToggle(true)}>
          {hasLabel}
        </button>
      </div>
      {present ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <NumberInputWithSteppers
            label={countLabel}
            value={count}
            min={1}
            max={maxCount}
            onChange={(next) => onChange({ count: next, area })}
            error={countError}
          />
          <NumberInputWithSteppers
            label={areaLabel}
            value={area}
            step={1}
            allowDecimals
            onChange={(next) => onChange({ count, area: next })}
            error={areaError}
          />
        </div>
      ) : (
        <FieldError message={countError ?? areaError} />
      )}
    </div>
  );
};

export default SpaceField;
