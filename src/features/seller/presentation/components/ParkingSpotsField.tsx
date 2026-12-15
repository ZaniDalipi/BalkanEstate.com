import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberInputWithSteppers from '@/components/shared/NumberInputWithSteppers';
import { fieldAnchorId } from '../../components/ListingFormHelpers';
import { MAX_INCLUDED_PARKING_SPOTS, parkingSpotsMode, spotsAfterToggle } from '../../domain/parkingSpots';
import { SpaceField } from './SpaceField';

interface ParkingSpotsFieldProps {
  propertyType: unknown;
  spots: number;
  /** Combined area of the spots in m²; asked only when parking comes with a home. */
  area: number;
  onChange: (next: { spots: number; area: number }) => void;
  error?: string;
  areaError?: string;
}

/**
 * The listing's parking.
 *
 * A parking listing is asked how many spaces it sells (its size is the
 * listing's own area). A home or premises is first asked whether it has
 * parking at all, then how many spots come with it and how big they are.
 */
export const ParkingSpotsField: React.FC<ParkingSpotsFieldProps> = ({
  propertyType, spots, area, onChange, error, areaError,
}) => {
  const { t } = useTranslation(['seller']);
  const mode = parkingSpotsMode(propertyType);
  const anchorId = fieldAnchorId('parking_spots');

  if (mode === 'none') return null;

  if (mode === 'sold') {
    return (
      <NumberInputWithSteppers
        label={t('seller:createListing.fields.parkingSpaces', 'Spaces')}
        value={spots}
        onChange={(next) => onChange({ spots: next, area })}
        error={error}
        anchorId={anchorId}
      />
    );
  }

  return (
    <SpaceField
      label={t('seller:createListing.fields.hasParking', 'Parking')}
      noneLabel={t('seller:createListing.fields.parkingNone', 'No parking')}
      hasLabel={t('seller:createListing.fields.parkingAvailable', 'Has parking')}
      countLabel={t('seller:createListing.fields.parkingSpots', 'Parking Spots')}
      areaLabel={t('seller:createListing.spaces.areaLabel', 'Total area (m²)')}
      count={spots}
      area={area}
      maxCount={MAX_INCLUDED_PARKING_SPOTS}
      onChange={(next) => onChange({ spots: next.count, area: next.area })}
      onToggle={(on) => onChange({ spots: spotsAfterToggle(on, spots), area: on ? area : 0 })}
      countError={error}
      areaError={areaError}
      anchorId={anchorId}
    />
  );
};

export default ParkingSpotsField;
