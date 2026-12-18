import React, { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { MAX_SPACE_NAME_LENGTH } from '@/shared/property/spaceItems';
import { FieldError } from '../../components/ListingFormHelpers';
import type { SpaceFormItem } from '../../domain/spaceItems';

export interface SpaceItemRowProps {
  row: SpaceFormItem;
  /** "Terrace 2": the placeholder, and the name used when left blank. */
  defaultName: string;
  nameLabel: string;
  areaLabel: string;
  removeLabel: string;
  onChange: (patch: Partial<Pick<SpaceFormItem, 'name' | 'area'>>) => void;
  onRemove: () => void;
  error?: string;
  anchorId?: string;
}

const inputClass =
  'block w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';

/** Reads the area box: empty or unusable is "not given" (0). */
const parseArea = (text: string): number => {
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) && value > 0 ? value : 0;
};

/** One balcony, terrace, basement room or parking spot: its name, its size, and a way to remove it. */
export const SpaceItemRow: React.FC<SpaceItemRowProps> = ({
  row, defaultName, nameLabel, areaLabel, removeLabel, onChange, onRemove, error, anchorId,
}) => {
  const nameId = useId();
  const areaId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <motion.li
      id={anchorId}
      initial={reduceMotion ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="min-w-0"
    >
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor={nameId} className="block text-xs font-medium text-gray-500 mb-1">{nameLabel}</label>
          <input
            id={nameId}
            type="text"
            value={row.name}
            placeholder={defaultName}
            maxLength={MAX_SPACE_NAME_LENGTH}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange({ name: event.target.value })}
            className={inputClass}
          />
        </div>
        <div className="w-24 shrink-0">
          <label htmlFor={areaId} className="block text-xs font-medium text-gray-500 mb-1">{areaLabel}</label>
          <input
            id={areaId}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={row.area > 0 ? row.area : ''}
            onChange={(event) => onChange({ area: parseArea(event.target.value) })}
            className={inputClass}
          />
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          title={removeLabel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <FieldError message={error} />
    </motion.li>
  );
};

export default SpaceItemRow;
