import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { Shimmer } from '@/src/shared/components/Shimmer';
import type { FloorplanLevel } from '@/src/shared/types/property.types';
import type { TourRoom } from '../../domain/tourRooms';
import { useTourParam } from '../hooks/useTourParam';
import { TourCard } from './TourCard';

const TourViewer = lazy(() => import('./TourViewer'));
const NO_PLANS: FloorplanLevel[] = [];

interface RoomsTourProps {
  /** Undefined while only the number of rooms is known. */
  rooms: TourRoom[] | undefined;
  /** The floor plans the rooms are placed on, by floor. */
  plans?: FloorplanLevel[];
  /** "Apartment A12 · 64 m²". */
  title: string;
  /** The tour opened or closed over the page (a sheet below hands over the keyboard). */
  onOpenChange?: (open: boolean) => void;
}

/** A home's own 360° tour: the card, and the viewer it opens (`?tour=` in the address). */
export const RoomsTour: React.FC<RoomsTourProps> = ({ rooms, plans = NO_PLANS, title, onOpenChange }) => {
  const { isOpen, roomId, open, close } = useTourParam();
  const showing = isOpen && !!rooms?.length;
  const tell = useRef(onOpenChange);
  tell.current = onOpenChange;
  useEffect(() => {
    if (!showing) return undefined;
    tell.current?.(true);
    return () => tell.current?.(false);
  }, [showing]);

  if (!rooms) return <Shimmer className="aspect-[2/1] w-full rounded-[22px]" />;
  if (!rooms.length) return null;
  return (
    <>
      <TourCard rooms={rooms} onOpen={open} />
      {showing && (
        <Suspense fallback={null}>
          <TourViewer rooms={rooms} title={title} plans={plans} startRoomId={roomId} onClose={close} />
        </Suspense>
      )}
    </>
  );
};
