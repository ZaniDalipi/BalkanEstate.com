import { describe, expect, it } from 'vitest';
import {
  dropIfUnnamed, isFloorPlanNote, namedNotes, newFloorPlanNote, notesOnFloor, parseFloorPlanNotes, sanitizeArea, updateNote,
  type FloorPlanNote,
} from '../domain/floorPlanNotes';
import { clampAxis, distance, followPivot, midpoint, pointOnPlan } from '../domain/panZoomMath';

const note = (extra: Partial<FloorPlanNote> = {}): FloorPlanNote =>
  ({ id: 'a', x: 10, y: 10, label: 'Hall', roomType: 'hallway', area: '', notes: '', ...extra });

describe('floor plan notes', () => {
  it('accepts only well-formed labels', () => {
    expect(isFloorPlanNote(note())).toBe(true);
    expect(isFloorPlanNote(note({ floor: 2 }))).toBe(true);
    expect(isFloorPlanNote({ ...note(), roomType: 'toString' })).toBe(false);
    expect(isFloorPlanNote(note({ floor: 1.5 }))).toBe(false);
    expect(isFloorPlanNote(note({ y: -1 }))).toBe(false);
    expect(isFloorPlanNote(null)).toBe(false);
  });

  it('reads saved text, dropping what is unreadable', () => {
    expect(parseFloorPlanNotes(null)).toEqual([]);
    expect(parseFloorPlanNotes('nope')).toEqual([]);
    expect(parseFloorPlanNotes('{"a":1}')).toEqual([]);
    expect(parseFloorPlanNotes(JSON.stringify([note(), { id: 1 }]))).toEqual([note()]);
  });

  it('creates a new pin, with the floor only above the first', () => {
    expect(newFloorPlanNote('n', 1, 2, 0)).toEqual({ id: 'n', x: 1, y: 2, label: '', roomType: 'other', area: '', notes: '' });
    expect(newFloorPlanNote('n', 1, 2, 2).floor).toBe(2);
  });

  it('cleans the area and refuses one out of range', () => {
    expect(sanitizeArea('1a2.5.3')).toBe('12.53');
    expect(sanitizeArea('')).toBe('');
    expect(sanitizeArea('99999')).toBe('99999');
    expect(sanitizeArea('100000')).toBeNull();
  });

  it('filters, updates and drops unnamed pins', () => {
    const list = [note(), note({ id: 'b', label: ' ', floor: 1 })];
    expect(namedNotes(list).map(n => n.id)).toEqual(['a']);
    expect(notesOnFloor(list, 1).map(n => n.id)).toEqual(['b']);
    expect(updateNote(list, 'a', { area: '5' })[0].area).toBe('5');
    expect(dropIfUnnamed(list, 'b').map(n => n.id)).toEqual(['a']);
    expect(dropIfUnnamed(list, 'a')).toBe(list);
  });
});

describe('pan and zoom math', () => {
  it('measures pointers', () => {
    expect(midpoint({ x: 0, y: 0 }, { x: 4, y: 2 })).toEqual({ x: 2, y: 1 });
    expect(midpoint({ x: 3, y: 4 })).toEqual({ x: 3, y: 4 });
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('keeps the point under the pivot when zooming', () => {
    const p = { x: 100, y: 50 };
    expect(followPivot({ x: 0, y: 0 }, p, p, 2)).toEqual({ x: -100, y: -50 });
    expect(followPivot({ x: 10, y: 10 }, { x: 0, y: 0 }, { x: 5, y: 5 }, 1)).toEqual({ x: 15, y: 15 });
  });

  it('clamps content to its frame', () => {
    expect(clampAxis(-10, 50, 100)).toBe(0);
    expect(clampAxis(80, 50, 100)).toBe(50);
    expect(clampAxis(10, 200, 100)).toBe(0);
    expect(clampAxis(-150, 200, 100)).toBe(-100);
  });

  it('finds the plan point under a screen point', () => {
    const view = { scale: 2, x: 10, y: 10 };
    expect(pointOnPlan({ x: 110, y: 60 }, { x: 0, y: 0 }, view, { width: 100, height: 50 })).toEqual({ x: 50, y: 50 });
    expect(pointOnPlan({ x: 5, y: 5 }, { x: 0, y: 0 }, view, { width: 100, height: 50 })).toBeNull();
  });
});
