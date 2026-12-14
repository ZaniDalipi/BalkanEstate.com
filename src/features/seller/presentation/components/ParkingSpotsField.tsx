import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberInputWithSteppers from '@/components/shared/NumberInputWithSteppers';
import { FieldError, fieldAnchorId, labelClasses } from '../../components/ListingFormHelpers';
import {
  MAX_INCLUDED_PARKING_SPOTS,
  hasParkingSpots,
  parkingSpotsMode,
  spotsAfterToggle,
} from '../../domain/parkingSpots';

interface ParkingSpotsFieldProps {
  propertyType: unknown;
  spots: number;
  onChange: (spots: number) => void;
  error?: string;
}

const choiceClasses = (selected: boolean) =>
  `min-h-[44px] flex-1 rounded-lg border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
    selected
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50'
  }`;

/**
 * The listing's parking spots.
 *
 * A parking listing is asked how many spaces it sells. A home or premises is
 * first asked whether it has parking at all, so "none" is an answer rather
 * than a zero left in a stepper, and then how many spots come with it.
 */
export const ParkingSpotsField: React.FC<ParkingSpotsFieldProps> = ({ propertyType, spots, onChange, error }) => {
  const { t } = useTranslation(['seller']);
  const mode = parkingSpotsMode(propertyType);
  const anchorId = fieldAnchorId('parking_spots');

  if (mode === 'none') return null;

  if (mode === 'sold') {
    return (
      <NumberInputWithSteppers
        label={t('seller:createListing.fields.parkingSpaces', 'Spaces')}
        value={spots}
        onChange={onChange}
        error={error}
        anchorId={anchorId}
      />
    );
  }

  const hasParking = hasParkingSpots(spots);
  const groupLabel = t('seller:createListing.fields.hasParking', 'Parking');

  return (
    <div id={anchorId} className="min-w-0">
      <span id="parking-choice-label" className={labelClasses}>{groupLabel}</span>
      <div role="radiogroup" aria-labelledby="parking-choice-label" className="flex gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={!hasParking}
          className={choiceClasses(!hasParking)}
          onClick={() => onChange(spotsAfterToggle(false, spots))}
        >
          {t('seller:createListing.fields.parkingNone', 'No parking')}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={hasParking}
          className={choiceClasses(hasParking)}
          onClick={() => onChange(spotsAfterToggle(true, spots))}
        >
          {t('seller:createListing.fields.parkingAvailable', 'Has parking')}
        </button>
      </div>
      {hasParking ? (
        <div className="mt-3">
          <NumberInputWithSteppers
            label={t('seller:createListing.fields.parkingSpots', 'Parking Spots')}
            value={spots}
            min={1}
            max={MAX_INCLUDED_PARKING_SPOTS}
            onChange={onChange}
            error={error}
          />
        </div>
      ) : (
        <FieldError message={error} />
      )}
    </div>
  );
};

export default ParkingSpotsField;
