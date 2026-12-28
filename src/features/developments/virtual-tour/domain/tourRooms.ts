/**
 * An apartment's own 360° tour: one uploaded panorama per room, optionally
 * placed on the apartment's floor plan. Pure rules only.
 */
import { PROPERTY_IMAGE_TAGS, type PropertyImageTag } from '@/src/shared/types/property.types';

/** The same rooms listing photos can show; their names are already translated. */
export const TOUR_ROOM_KINDS = PROPERTY_IMAGE_TAGS;
export type TourRoomKind = PropertyImageTag;
/** Mirrors the backend's modules/unitTours. */
export const MAX_TOUR_ROOMS = 20;
export const MAX_ROOM_NAME = 40;

export interface TourSpot {
  /** Percent of the plan's width and height. */
  x: number;
  y: number;
  /** Which way the middle of the picture faces: degrees clockwise from the plan's top. */
  angle: number;
}

export interface TourRoom {
  id: string;
  kind: TourRoomKind;
  /** The owner's own name for it; else the kind's name is shown. */
  name?: string;
  url: string;
  width: number;
  height: number;
  spot?: TourSpot;
}

/** What says that a home can be walked through: a link to a tour elsewhere, or rooms of its own. */
export interface TouredUnit {
  virtualTourUrl?: string;
  tourRoomCount?: number;
  tourRooms?: TourRoom[];
}

export const tourRoomCount = (unit: TouredUnit): number => unit.tourRooms?.length ?? unit.tourRoomCount ?? 0;
export const hasTour = (unit: TouredUnit): boolean => !!unit.virtualTourUrl || tourRoomCount(unit) > 0;

/**
 * What each room is called: the owner's name, else its kind ("Kitchen"),
 * numbered when several share it ("Bedroom 1", "Bedroom 2"); a room of no
 * particular kind is "Room 3".
 */
export const roomLabels = (rooms: readonly Pick<TourRoom, 'kind' | 'name'>[], kindName: (kind: TourRoomKind) => string, roomNumber: (n: number) => string): string[] => {
  const plain = (r: Pick<TourRoom, 'kind' | 'name'>) => !r.name && r.kind !== 'other';
  return rooms.map((r, i) => {
    if (r.name) return r.name;
    if (!plain(r)) return roomNumber(i + 1);
    const same = rooms.filter((o) => plain(o) && o.kind === r.kind);
    return same.length > 1 ? `${kindName(r.kind)} ${same.indexOf(r) + 1}` : kindName(r.kind);
  });
};

const WORDS: ReadonlyArray<readonly [RegExp, TourRoomKind]> = [
  [/living|salon|dnevn/, 'living_room'],
  [/kitchen|kuhinj|kuzhin/, 'kitchen'],
  [/dining/, 'dining_room'],
  [/kids|child|nursery/, 'kids_room'],
  [/bath|kupat|banj/, 'bathroom'],
  [/\bwc\b|toilet/, 'wc'],
  [/bed|spava|gjum/, 'bedroom'],
  [/hall|corridor|entr|hodnik|korridor/, 'hallway'],
  [/office|study/, 'office'],
  [/laundry/, 'laundry'],
  [/balcon|balkon/, 'balcony'],
  [/terrace|terras|teras/, 'terrace'],
  [/garden/, 'garden'],
];

/** A first guess at the room from the file's name ("bedroom_2.jpg"); the owner can change it. */
export const guessRoomKind = (fileName: string): TourRoomKind => {
  const name = fileName.toLowerCase().replace(/[_\-.]+/g, ' ');
  return WORDS.find(([word]) => word.test(name))?.[1] ?? 'other';
};
