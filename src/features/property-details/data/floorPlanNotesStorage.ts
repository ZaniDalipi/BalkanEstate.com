import { namedNotes, parseFloorPlanNotes, type FloorPlanNote } from '../domain/floorPlanNotes';

/** Room labels are kept on this device, per listing. */
export const floorPlanNotesKey = (propertyId?: string) => (propertyId ? `floorplan-annotations-${propertyId}` : null);

export const loadFloorPlanNotes = (propertyId?: string): FloorPlanNote[] => {
  const key = floorPlanNotesKey(propertyId);
  if (!key) return [];
  try {
    return parseFloorPlanNotes(localStorage.getItem(key));
  } catch {
    return [];
  }
};

/** Saves the named labels; storage that is full or unavailable is ignored. */
export const saveFloorPlanNotes = (propertyId: string | undefined, notes: FloorPlanNote[]) => {
  const key = floorPlanNotesKey(propertyId);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(namedNotes(notes)));
  } catch {
    // localStorage full or unavailable — silently fail
  }
};
