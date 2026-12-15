import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LABEL_MAX_LENGTH, NOTES_MAX_LENGTH, dropIfUnnamed, newFloorPlanNote, noteFloor, sanitizeArea, updateNote,
  type FloorPlanNote, type RoomType,
} from '../../../domain/floorPlanNotes';
import { loadFloorPlanNotes, saveFloorPlanNotes } from '../../../data/floorPlanNotesStorage';
import type { Point } from '../../../domain/panZoomMath';

/**
 * The visitor's room labels on the plan (saved on this device per listing): which one is
 * being named, which one's details are open, and the edits.
 */
export function useFloorPlanNotes(propertyId: string | undefined) {
  const [notes, setNotes] = useState<FloorPlanNote[]>(() => loadFloorPlanNotes(propertyId));
  const [editing, setEditing] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Persist labels whenever they change
  useEffect(() => {
    saveFloorPlanNotes(propertyId, notes);
  }, [notes, propertyId]);

  // Focus the name input when naming starts
  useEffect(() => {
    if (editing) requestAnimationFrame(() => inputRef.current?.focus());
  }, [editing]);

  const add = useCallback((at: Point, floor: number) => {
    const id = `ann-${Date.now()}`;
    setNotes(prev => [...prev, newFloorPlanNote(id, at.x, at.y, floor)]);
    setEditing(id);
    setDetail(null);
  }, []);

  const changeLabel = useCallback((id: string, label: string) => {
    if (label.length > LABEL_MAX_LENGTH) return;
    setNotes(prev => updateNote(prev, id, { label }));
  }, []);

  const submitLabel = useCallback((id: string, removeIfEmpty = true) => {
    if (removeIfEmpty) setNotes(prev => dropIfUnnamed(prev, id));
    setEditing(null);
  }, []);

  const remove = useCallback((id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    setEditing(e => (e === id ? null : e));
    setDetail(d => (d === id ? null : d));
  }, []);

  const changeRoomType = useCallback((id: string, roomType: RoomType) => {
    setNotes(prev => updateNote(prev, id, { roomType }));
  }, []);

  const changeArea = useCallback((id: string, value: string) => {
    const area = sanitizeArea(value);
    if (area === null) return;
    setNotes(prev => updateNote(prev, id, { area }));
  }, []);

  const changeNotes = useCallback((id: string, text: string) => {
    if (text.length > NOTES_MAX_LENGTH) return;
    setNotes(prev => updateNote(prev, id, { notes: text }));
  }, []);

  const toggleDetail = useCallback((id: string) => {
    setDetail(prev => (prev === id ? null : id));
    setEditing(null);
  }, []);

  /** Rename: close the details and edit the name. */
  const rename = useCallback((id: string) => { setDetail(null); setEditing(id); }, []);
  const closeDetail = useCallback(() => setDetail(null), []);
  const closeAll = useCallback(() => { setEditing(null); setDetail(null); }, []);

  const clearFloor = useCallback((floor: number) => {
    setNotes(prev => prev.filter(n => noteFloor(n) !== floor));
    setEditing(null);
    setDetail(null);
  }, []);

  return {
    notes, editing, detail, inputRef, add, changeLabel, submitLabel, remove, changeRoomType, changeArea,
    changeNotes, toggleDetail, rename, setEditing, setDetail, closeDetail, closeAll, clearFloor,
  };
}

export type FloorPlanNotes = ReturnType<typeof useFloorPlanNotes>;
