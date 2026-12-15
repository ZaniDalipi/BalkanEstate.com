import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FieldErrors, ListingData } from '../../components/ListingFormHelpers';
import { fieldAnchorId } from '../../components/ListingFormHelpers';
import { spacesForType, toggleSpace, type ExtraSpace } from '../../domain/extraSpaces';
import { parkingSpotsMode } from '../../domain/parkingSpots';
import { ParkingSpotsField } from './ParkingSpotsField';
import { SpaceField } from './SpaceField';

interface ExtraSpacesSectionProps {
  listingData: ListingData;
  setListingData: React.Dispatch<React.SetStateAction<ListingData>>;
  fieldErrors: FieldErrors;
}

/** English shown while a locale still lacks the keys. */
const SPACE_TEXT: Record<ExtraSpace['id'], { label: string; none: string; has: string; count: string }> = {
  balcony: { label: 'Balcony', none: 'No balcony', has: 'Has balconies', count: 'Balconies' },
  terrace: { label: 'Terrace', none: 'No terrace', has: 'Has a terrace', count: 'Terraces' },
  basement: { label: 'Basement', none: 'No basement', has: 'Has a basement', count: 'Basement rooms' },
};

/**
 * What comes with the listing besides its rooms: balconies, terrace, basement
 * and the parking spots, each with how many and how big. Shows only the ones
 * the listing's type has, and nothing at all for a type that has none.
 */
export const ExtraSpacesSection: React.FC<ExtraSpacesSectionProps> = ({ listingData, setListingData, fieldErrors }) => {
  const { t } = useTranslation(['seller']);
  const spaces = spacesForType(listingData.propertyType);
  const parkingIncluded = parkingSpotsMode(listingData.propertyType) === 'included';

  if (spaces.length === 0 && !parkingIncluded) return null;

  const setSpace = (space: ExtraSpace, next: { count: number; area: number }) =>
    setListingData((p) => ({ ...p, [space.count]: next.count, [space.area]: next.area }));

  return (
    <fieldset className="mt-6">
      <legend className="text-base font-semibold text-gray-800 mb-1">
        {t('seller:createListing.spaces.title', 'Balconies, terrace, basement & parking')}
      </legend>
      <p className="text-sm text-gray-500 mb-3">
        {t('seller:createListing.spaces.hint', 'Add how many there are and their total area in m².')}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {spaces.map((space) => {
          const text = SPACE_TEXT[space.id];
          const count = listingData[space.count];
          const area = listingData[space.area];
          return (
            <SpaceField
              key={space.id}
              label={t(`seller:createListing.spaces.${space.id}.label`, text.label)}
              noneLabel={t(`seller:createListing.spaces.${space.id}.none`, text.none)}
              hasLabel={t(`seller:createListing.spaces.${space.id}.has`, text.has)}
              countLabel={t(`seller:createListing.spaces.${space.id}.count`, text.count)}
              areaLabel={t('seller:createListing.spaces.areaLabel', 'Total area (m²)')}
              count={count}
              area={area}
              maxCount={space.maxCount}
              onChange={(next) => setSpace(space, next)}
              onToggle={(on) => setSpace(space, toggleSpace(on, count, area, space.maxCount))}
              countError={fieldErrors[space.count]}
              areaError={fieldErrors[space.area]}
              anchorId={fieldAnchorId(space.count)}
            />
          );
        })}
        {parkingIncluded && (
          <ParkingSpotsField
            propertyType={listingData.propertyType}
            spots={listingData.parking_spots}
            area={listingData.parkingArea}
            onChange={({ spots, area }) => setListingData((p) => ({ ...p, parking_spots: spots, parkingArea: area }))}
            error={fieldErrors.parking_spots}
            areaError={fieldErrors.parkingArea}
          />
        )}
      </div>
    </fieldset>
  );
};

export default ExtraSpacesSection;
