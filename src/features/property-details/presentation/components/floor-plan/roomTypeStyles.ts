import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoomType } from '../../../domain/floorPlanNotes';

/** Each room type's colour on the plan: the pin, the label's pointer and the ring. */
export const ROOM_TYPE_STYLES: Record<RoomType, { bg: string; border: string; ring: string }> = {
  bedroom: { bg: 'bg-blue-500', border: 'border-t-blue-500', ring: 'ring-blue-300' },
  bathroom: { bg: 'bg-cyan-500', border: 'border-t-cyan-500', ring: 'ring-cyan-300' },
  kitchen: { bg: 'bg-orange-500', border: 'border-t-orange-500', ring: 'ring-orange-300' },
  living: { bg: 'bg-emerald-500', border: 'border-t-emerald-500', ring: 'ring-emerald-300' },
  dining: { bg: 'bg-violet-500', border: 'border-t-violet-500', ring: 'ring-violet-300' },
  office: { bg: 'bg-indigo-500', border: 'border-t-indigo-500', ring: 'ring-indigo-300' },
  garage: { bg: 'bg-neutral-500', border: 'border-t-neutral-500', ring: 'ring-neutral-300' },
  storage: { bg: 'bg-stone-500', border: 'border-t-stone-500', ring: 'ring-stone-300' },
  balcony: { bg: 'bg-teal-500', border: 'border-t-teal-500', ring: 'ring-teal-300' },
  hallway: { bg: 'bg-rose-400', border: 'border-t-rose-400', ring: 'ring-rose-300' },
  other: { bg: 'bg-amber-500', border: 'border-t-amber-500', ring: 'ring-amber-300' },
};

export const roomTypeStyle = (type: RoomType) => ROOM_TYPE_STYLES[type] || ROOM_TYPE_STYLES.other;

/** The translated name of a room type. */
export function useRoomTypeLabel() {
  const { t } = useTranslation(['property']);
  return useCallback((type: RoomType): string => {
    const labels: Record<RoomType, string> = {
      bedroom: t('property:floorPlan.viewer.rooms.bedroom', 'Bedroom'),
      bathroom: t('property:floorPlan.viewer.rooms.bathroom', 'Bathroom'),
      kitchen: t('property:floorPlan.viewer.rooms.kitchen', 'Kitchen'),
      living: t('property:floorPlan.viewer.rooms.living', 'Living Room'),
      dining: t('property:floorPlan.viewer.rooms.dining', 'Dining Room'),
      office: t('property:floorPlan.viewer.rooms.office', 'Office'),
      garage: t('property:floorPlan.viewer.rooms.garage', 'Garage'),
      storage: t('property:floorPlan.viewer.rooms.storage', 'Storage'),
      balcony: t('property:floorPlan.viewer.rooms.balcony', 'Balcony'),
      hallway: t('property:floorPlan.viewer.rooms.hallway', 'Hallway'),
      other: t('property:floorPlan.viewer.rooms.other', 'Other'),
    };
    return labels[type];
  }, [t]);
}
