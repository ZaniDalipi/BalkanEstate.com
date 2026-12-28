import React from 'react';
import type { PublicUnit } from '../../../../types';
import { formatArea } from '../../../../utils/format';
import { unitArea } from '../../../../utils/unitFilters';
import { RoomsTour, tourRoomCount } from '@/src/features/virtual-tour';
import { useUnitText } from '../useUnitText';
import { TourButton } from './TourButton';

interface UnitTourProps {
  unit: PublicUnit;
  /** The full-screen tour opened or closed. */
  onOpenChange?: (open: boolean) => void;
}

/** The way into an apartment's 360° tour: its own 360° rooms, the link to a tour elsewhere, or both. A linked listing's tour only stands in when the apartment has none of its own. */
export const UnitTour: React.FC<UnitTourProps> = ({ unit, onOpenChange }) => {
  const txt = useUnitText();
  if (tourRoomCount(unit) === 0) return <TourButton unit={unit} />;
  const area = unitArea(unit);
  // The rooms are placed on the apartment's own plan, never on its listing's.
  const plans = unit.floorplanSource === 'unit' && unit.floorplan ? [{ url: unit.floorplan.url }] : undefined;
  return (
    <div className="space-y-3">
      <RoomsTour rooms={unit.tourRooms} plans={plans} title={[txt.title(unit), area ? formatArea(area) : null].filter(Boolean).join(' · ')} onOpenChange={onOpenChange} />
      {unit.tourSource === 'unit' && <TourButton unit={unit} second />}
    </div>
  );
};
