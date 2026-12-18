import React, { useId } from 'react';
import { Plus } from 'lucide-react';
import { spaceItemName, type SpaceItemKind } from '@/shared/property/spaceItems';
import { FieldError } from '../../components/ListingFormHelpers';
import {
  MAX_SPACE_ITEMS, addRow, removeRow, rowsAfterToggle, updateRow, type SpaceFormItem,
} from '../../domain/spaceItems';
import { SpaceItemRow } from './SpaceItemRow';

/** Everything the field says, already in the seller's language. */
export interface SpaceItemsText {
  label: string;
  none: string;
  has: string;
  add: string;
  /** The numbered default name: "Terrace 2". */
  item: (n: number) => string;
  nameLabel: string;
  areaLabel: string;
  remove: (name: string) => string;
  full: string;
}

export interface SpaceItemsFieldProps {
  kind: SpaceItemKind;
  text: SpaceItemsText;
  rows: SpaceFormItem[];
  onRowsChange: (rows: SpaceFormItem[]) => void;
  rowError: (index: number) => string | undefined;
  rowAnchorId: (index: number) => string;
  /** A problem with the kind as a whole (its count or total area). */
  error?: string;
  anchorId?: string;
}

const choiceClasses = (selected: boolean) =>
  `min-h-[44px] flex-1 rounded-lg border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
    selected ? 'border-primary bg-primary/10 text-primary' : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50'
  }`;

/**
 * Balconies (or terraces, basement rooms, parking spots) added one by one.
 *
 * The seller first says whether there are any; each one is then its own row,
 * with a name if they want one ("Rooftop") and its size. A row left unnamed
 * is "Terrace 1", "Terrace 2", … — the placeholder shows which.
 */
export const SpaceItemsField: React.FC<SpaceItemsFieldProps> = ({
  kind, text, rows, onRowsChange, rowError, rowAnchorId, error, anchorId,
}) => {
  const labelId = useId();
  const present = rows.length > 0;
  const full = rows.length >= MAX_SPACE_ITEMS[kind];

  return (
    <div id={anchorId} className="min-w-0 rounded-xl border border-gray-200 p-3">
      <span id={labelId} className="block text-sm font-medium text-gray-700 mb-2">{text.label}</span>
      <div role="radiogroup" aria-labelledby={labelId} className="flex gap-2">
        <button type="button" role="radio" aria-checked={!present} className={choiceClasses(!present)} onClick={() => onRowsChange(rowsAfterToggle(rows, kind, false))}>
          {text.none}
        </button>
        <button type="button" role="radio" aria-checked={present} className={choiceClasses(present)} onClick={() => onRowsChange(rowsAfterToggle(rows, kind, true))}>
          {text.has}
        </button>
      </div>
      {present && (
        <>
          <ul className="mt-3 space-y-3" aria-label={text.label}>
            {rows.map((row, index) => {
              const defaultName = text.item(index + 1);
              return (
                <SpaceItemRow
                  key={index}
                  row={row}
                  defaultName={defaultName}
                  nameLabel={text.nameLabel}
                  areaLabel={text.areaLabel}
                  removeLabel={text.remove(spaceItemName(row, index, text.item))}
                  onChange={(patch) => onRowsChange(updateRow(rows, index, patch))}
                  onRemove={() => onRowsChange(removeRow(rows, index))}
                  error={rowError(index)}
                  anchorId={rowAnchorId(index)}
                />
              );
            })}
          </ul>
          <button
            type="button"
            disabled={full}
            onClick={() => onRowsChange(addRow(rows, kind))}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-dashed border-primary/50 px-3 text-sm font-medium text-primary hover:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400 disabled:hover:bg-transparent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {text.add}
          </button>
          {full && <p className="mt-1 text-xs text-gray-500">{text.full}</p>}
        </>
      )}
      <FieldError message={error} />
    </div>
  );
};

export default SpaceItemsField;
