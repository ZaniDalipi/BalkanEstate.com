import React, { Suspense, lazy, useEffect, useRef } from 'react';
import type { PublicUnit } from '../../../types';
import { Shimmer } from '../../../components/shared/Shimmer';
import { useTourParam } from '../hooks/useTourParam';
import { TourCard } from './TourCard';

const TourViewer = lazy(() => import('./TourViewer'));

interface RoomsTourProps {
  unit: Pick<PublicUnit, 'tourRooms' | 'floorplan' | 'floorplanSource'>;
  /** "Apartment A12 · 64 m²". */
  title: string;
  /** The tour opened or closed over the page (a sheet below hands over the keyboard). */
  onOpenChange?: (open: boolean) => void;
}

/** An apartment's own 360° tour: the card, and the viewer it opens (`?tour=` in the address). */
export const RoomsTour: React.FC<RoomsTourProps> = ({ unit, title, onOpenChange }) => {
  const { isOpen, roomId, open, close } = useTourParam();
  const rooms = unit.tourRooms;
  const showing = isOpen && !!rooms?.length;
  const tell = useRef(onOpenChange);
  tell.current = onOpenChange;
  useEffect(() => {
    if (!showing) return undefined;
    tell.current?.(true);
    return () => tell.current?.(false);
  }, [showing]);

  // The list row knows only how many rooms there are; the rooms come with the apartment.
  if (!rooms) return <Shimmer className="aspect-[2/1] w-full rounded-[22px]" />;
  if (!rooms.length) return null;
  return (
    <>
      <TourCard rooms={rooms} onOpen={open} />
      {showing && (
        <Suspense fallback={null}>
          {/* The rooms are placed on the apartment's own plan, never on its listing's. */}
          <TourViewer rooms={rooms} title={title} planUrl={unit.floorplanSource === 'unit' ? unit.floorplan?.url : undefined} startRoomId={roomId} onClose={close} />
        </Suspense>
      )}
    </>
  );
};
