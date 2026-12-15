/**
 * Room labels a visitor puts on a floor plan (kept on their device): the label rules,
 * reading saved labels back, and the edits the viewer makes.
 */

export const ROOM_TYPES = ['bedroom', 'bathroom', 'kitchen', 'living', 'dining', 'office', 'garage', 'storage', 'balcony', 'hallway', 'other'] as const;
export type RoomType = typeof ROOM_TYPES[number];

export const LABEL_MAX_LENGTH = 40;
export const NOTES_MAX_LENGTH = 200;
export const AREA_MAX = 99999;

export interface FloorPlanNote {
  id: string;
  x: number; // percentage of image width
  y: number; // percentage of image height
  label: string;
  roomType: RoomType;
  area: string; // stored as string to avoid NaN issues, validated on save
  notes: string;
  floor?: number; // which floor plan the label is on (absent = first)
}

export const isRoomType = (value: unknown): value is RoomType =>
  typeof value === 'string' && (ROOM_TYPES as readonly string[]).includes(value);

/** A saved label is used only if every field has the right type and range. */
export const isFloorPlanNote = (value: unknown): value is FloorPlanNote => {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.x === 'number' && obj.x >= 0 && obj.x <= 100 &&
    typeof obj.y === 'number' && obj.y >= 0 && obj.y <= 100 &&
    typeof obj.label === 'string' && obj.label.length <= LABEL_MAX_LENGTH &&
    isRoomType(obj.roomType) &&
    typeof obj.area === 'string' &&
    typeof obj.notes === 'string' && obj.notes.length <= NOTES_MAX_LENGTH &&
    (obj.floor === undefined || (Number.isInteger(obj.floor) && (obj.floor as number) >= 0))
  );
};

/** Saved labels from their JSON text; anything unreadable or invalid is dropped. */
export const parseFloorPlanNotes = (raw: string | null): FloorPlanNote[] => {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isFloorPlanNote) : [];
  } catch {
    return [];
  }
};

/** Only labels with a name are kept (a pin still being named is not). */
export const namedNotes = (notes: FloorPlanNote[]) => notes.filter(n => n.label.trim());

export const noteFloor = (note: FloorPlanNote) => note.floor ?? 0;
export const notesOnFloor = (notes: FloorPlanNote[], floor: number) => notes.filter(n => noteFloor(n) === floor);

/** A new, unnamed pin at a point on the plan (percentages). */
export const newFloorPlanNote = (id: string, x: number, y: number, floor: number): FloorPlanNote =>
  ({ id, x, y, label: '', roomType: 'other', area: '', notes: '', ...(floor > 0 ? { floor } : {}) });

/**
 * The area as typed, kept to digits and one decimal point; `null` when it is out of
 * range (the edit is refused).
 */
export const sanitizeArea = (value: string): string | null => {
  const sanitized = value.replace(/[^0-9.]/g, '');
  const parts = sanitized.split('.');
  const cleaned = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : sanitized;
  const num = parseFloat(cleaned);
  if (cleaned !== '' && (num < 0 || num > AREA_MAX)) return null;
  return cleaned;
};

export const updateNote = (notes: FloorPlanNote[], id: string, patch: Partial<FloorPlanNote>) =>
  notes.map(n => (n.id === id ? { ...n, ...patch } : n));

/** Drop the pin if it was left without a name. */
export const dropIfUnnamed = (notes: FloorPlanNote[], id: string) => {
  const note = notes.find(n => n.id === id);
  return note && !note.label.trim() ? notes.filter(n => n.id !== id) : notes;
};
