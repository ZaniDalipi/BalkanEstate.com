import React from 'react';
import type { PublicUnit } from '../../../../types';
import { formatArea } from '../../../../utils/format';
import { unitArea } from '../../../../utils/unitFilters';
import { RoomsTour, tourRoomCount } from '../../../../virtual-tour';
import { useUnitText } from '../useUnitText';
import { TourButton } from './TourButton';

interface UnitTourProps {
  unit: PublicUnit;
  /** The full-screen tour opened or closed. */
  onOpenChange?: (open: boolean) => void;
}

/** The way into an apartment's 360° tour: its own rooms, else the link to a tour elsewhere. */
export const UnitTour: React.FC<UnitTourProps> = ({ unit, onOpenChange }) => {
  const txt = useUnitText();
  if (tourRoomCount(unit) === 0) return <TourButton unit={unit} />;
  const area = unitArea(unit);
  return <RoomsTour unit={unit} title={[txt.title(unit), area ? formatArea(area) : null].filter(Boolean).join(' · ')} onOpenChange={onOpenChange} />;
};
