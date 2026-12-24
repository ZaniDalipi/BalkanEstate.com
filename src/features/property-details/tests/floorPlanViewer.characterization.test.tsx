/**
 * Characterization tests for the floor-plan viewer, written before the P3-B6b split and
 * kept unchanged after it: the room labels saved on this device (key, validation, only
 * named labels saved), editing a label's area and notes, floors, tabs and closing.
 * The test i18n mock returns keys; the setup's localStorage is a mock backed here by a map.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { FloorplanLevel, PropertyImage } from '@/src/shared/types/models';
import FloorPlanViewerModal from '../presentation/components/FloorPlanViewerModal';

const KEY = 'floorplan-annotations-p1';
let store: Record<string, string>;

const note = (extra: Record<string, unknown> = {}) => ({
  id: 'a1', x: 10, y: 20, label: 'Kitchen', roomType: 'kitchen', area: '12', notes: '', ...extra,
});
const saved = () => JSON.parse(store[KEY] ?? 'null');
const floors: FloorplanLevel[] = [{ url: 'https://cdn/plan1.png', label: 'Ground' }, { url: 'https://cdn/plan2.png', label: 'Upper' }];

const open = (props: Partial<React.ComponentProps<typeof FloorPlanViewerModal>> = {}) => {
  const onClose = vi.fn();
  render(<FloorPlanViewerModal floors={floors} propertyId="p1" onClose={onClose} {...props} />);
  return { onClose };
};
/** The sidebar's list of labels (buttons with the label's name). */
const labelButton = (name: string) => screen.getAllByText(name).map(el => el.closest('button')).find(b => b?.className.includes('w-full')) as HTMLElement;

beforeEach(() => {
  store = {};
  vi.mocked(localStorage.setItem).mockClear();
  vi.mocked(localStorage.getItem).mockImplementation((k: string) => store[k] ?? null);
  vi.mocked(localStorage.setItem).mockImplementation((k: string, v: string) => { store[k] = v; });
});

describe('saved room labels', () => {
  it('loads the valid labels for this listing and drops the invalid ones', () => {
    store[KEY] = JSON.stringify([
      note(),
      note({ id: 'bad-x', x: 140, label: 'OffPlan' }),
      note({ id: 'bad-type', roomType: 'castle', label: 'Castle' }),
      note({ id: 'bad-label', label: 'x'.repeat(41) }),
      note({ id: 'bad-notes', label: 'Long', notes: 'n'.repeat(201) }),
      note({ id: 'bad-floor', label: 'Neg', floor: -1 }),
      'junk',
    ]);
    open();
    expect(screen.getAllByText('Kitchen').length).toBeGreaterThan(0);
    for (const gone of ['OffPlan', 'Castle', 'Long', 'Neg']) expect(screen.queryByText(gone)).toBeNull();
    expect(saved()).toEqual([note()]);
  });

  it('saves only named labels, under the listing key', () => {
    store[KEY] = JSON.stringify([note(), note({ id: 'a2', label: '' }), note({ id: 'a3', label: '   ' })]);
    open();
    expect(saved().map((n: { id: string }) => n.id)).toEqual(['a1']);
  });

  it('treats unreadable storage as no labels', () => {
    store[KEY] = '{not json';
    open();
    expect(screen.getByText('property:floorPlan.viewer.labelsHint')).toBeInTheDocument();
  });

  it('saves nothing without a listing id', () => {
    open({ propertyId: undefined });
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });
});

describe('editing a label', () => {
  const openDetails = () => {
    store[KEY] = JSON.stringify([note()]);
    open();
    fireEvent.click(labelButton('Kitchen'));
    return screen.getByPlaceholderText('property:floorPlan.viewer.areaPlaceholder') as HTMLInputElement;
  };

  it('keeps only digits and one decimal point in the area, up to 99999', () => {
    const area = openDetails();
    fireEvent.change(area, { target: { value: '1a2.5.3' } });
    expect(area.value).toBe('12.53');
    expect(saved()[0].area).toBe('12.53');
    fireEvent.change(area, { target: { value: '100000' } });
    expect(area.value).toBe('12.53');
  });

  it('changes the room type and the notes, with notes capped at 200 characters', () => {
    openDetails();
    const popover = screen.getByPlaceholderText('property:floorPlan.viewer.notesPlaceholder').closest('.bg-white') as HTMLElement;
    fireEvent.change(within(popover).getByRole('combobox'), { target: { value: 'office' } });
    fireEvent.change(within(popover).getByPlaceholderText('property:floorPlan.viewer.notesPlaceholder'), { target: { value: 'South window' } });
    expect(saved()[0]).toMatchObject({ roomType: 'office', notes: 'South window' });
    fireEvent.change(within(popover).getByPlaceholderText('property:floorPlan.viewer.notesPlaceholder'), { target: { value: 'n'.repeat(201) } });
    expect(saved()[0].notes).toBe('South window');
  });

  it('deletes a label', () => {
    openDetails();
    fireEvent.click(screen.getByText('common:delete'));
    expect(saved()).toEqual([]);
    expect(screen.getByText('property:floorPlan.viewer.labelsHint')).toBeInTheDocument();
  });

  it('clears the labels of the floor on show only', () => {
    store[KEY] = JSON.stringify([note(), note({ id: 'up', label: 'Loft', floor: 1 })]);
    open();
    fireEvent.click(screen.getByText('property:floorPlan.viewer.clearLabels'));
    expect(saved().map((n: { id: string }) => n.id)).toEqual(['up']);
  });
});

describe('floors, tabs and closing', () => {
  it("shows each floor's own labels", () => {
    store[KEY] = JSON.stringify([note(), note({ id: 'up', label: 'Loft', floor: 1 })]);
    open();
    expect(screen.queryByText('Loft')).toBeNull();
    const [, upper] = screen.getAllByRole('button', { name: /Upper/ });
    fireEvent.click(upper);
    expect(screen.getAllByText('Loft').length).toBeGreaterThan(0);
    expect(screen.queryByText('Kitchen')).toBeNull();
  });

  it('opens on the photos tab with photos, and shows the counter', () => {
    const photos = [{ url: 'https://cdn/a.jpg' }, { url: 'https://cdn/b.jpg', floorplanSpot: { x: 5, y: 5 } }] as PropertyImage[];
    const onPhotoChange = vi.fn();
    open({ photos, initialTab: 'photos', initialPhotoUrl: 'https://cdn/b.jpg', onPhotoChange });
    expect(screen.getByRole('tab', { name: 'property:floorPlan.viewer.photosTab' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('property:floorPlan.viewer.photoCounter')).toBeInTheDocument();
    expect(onPhotoChange).toHaveBeenLastCalledWith('https://cdn/b.jpg');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onPhotoChange).toHaveBeenLastCalledWith('https://cdn/a.jpg');
  });

  it('closes on Escape and from the close button', () => {
    const { onClose } = open();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTitle('property:floorPlan.viewer.closeShortcut'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('leaves annotate mode on Escape before closing', () => {
    const { onClose } = open();
    const pin = screen.getByRole('button', { name: 'property:floorPlan.viewer.annotateMode' });
    fireEvent.click(pin);
    expect(pin).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('property:floorPlan.viewer.clickToAddLabel')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(pin).toHaveAttribute('aria-pressed', 'false');
    expect(onClose).not.toHaveBeenCalled();
  });
});
