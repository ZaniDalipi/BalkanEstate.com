import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SpaceItemKind } from '@/shared/property/spaceItems';
import type { FieldErrors, ListingData } from '../../components/ListingFormHelpers';
import { fieldAnchorId } from '../../components/ListingFormHelpers';
import {
  SPACE_FORM_FIELDS, rowsForKind, spaceItemErrorKey, spaceKindsForType, withKindRows, type SpaceFormItem,
} from '../../domain/spaceItems';
import { useSpaceItemsText } from '../hooks/useSpaceItemsText';
import { SpaceItemsField } from './SpaceItemsField';

interface ExtraSpacesSectionProps {
  listingData: ListingData;
  setListingData: React.Dispatch<React.SetStateAction<ListingData>>;
  fieldErrors: FieldErrors;
}

interface KindFieldProps extends ExtraSpacesSectionProps {
  kind: SpaceItemKind;
}

/** One kind's rows, read from the form and written back with its count and total area. */
const KindField: React.FC<KindFieldProps> = ({ kind, listingData, setListingData, fieldErrors }) => {
  const text = useSpaceItemsText(kind);
  const { count, area } = SPACE_FORM_FIELDS[kind];
  const rows = rowsForKind(listingData.spaceItems, kind, listingData[count], listingData[area]);

  const setRows = (next: SpaceFormItem[]) => setListingData((p) => ({ ...p, ...withKindRows(p, kind, next) }));

  return (
    <SpaceItemsField
      kind={kind}
      text={text}
      rows={rows}
      onRowsChange={setRows}
      rowError={(index) => fieldErrors[spaceItemErrorKey(kind, index)]}
      rowAnchorId={(index) => fieldAnchorId(spaceItemErrorKey(kind, index))}
      error={fieldErrors[count] ?? fieldErrors[area]}
      anchorId={fieldAnchorId(count)}
    />
  );
};

/**
 * What comes with the listing besides its rooms: balconies, terraces,
 * basement rooms and parking spots, each added one by one with an optional
 * name and size. Shows only the kinds the listing's type has, and nothing at
 * all for a type that has none.
 */
export const ExtraSpacesSection: React.FC<ExtraSpacesSectionProps> = (props) => {
  const { t } = useTranslation(['seller']);
  const kinds = spaceKindsForType(props.listingData.propertyType);

  if (kinds.length === 0) return null;

  return (
    <fieldset className="mt-6">
      <legend className="text-base font-semibold text-gray-800 mb-1">
        {t('seller:createListing.spaces.title', 'Balconies, terrace, basement & parking')}
      </legend>
      <p className="text-sm text-gray-500 mb-3">
        {t(
          'seller:createListing.spaces.itemsHint',
          'Add each one separately. Give it a name if you like; otherwise it is numbered (Terrace 1, Terrace 2…).',
        )}
      </p>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {kinds.map((kind) => (
          <KindField key={kind} kind={kind} {...props} />
        ))}
      </div>
    </fieldset>
  );
};

export default ExtraSpacesSection;
