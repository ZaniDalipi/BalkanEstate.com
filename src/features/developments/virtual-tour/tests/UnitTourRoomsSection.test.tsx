import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, userEvent, waitFor } from '@/src/tests/test-utils';
import { ConfirmationProvider } from '@/src/shared/hooks/useConfirmation';
import type { DashboardUnit } from '../../types';

vi.mock('react-i18next', async () => (await import('../../components/public/explorer/__tests__/i18nMock')).default);
vi.mock('../data/tourRoomsApi', () => ({ addTourRoom: vi.fn(), saveTourRooms: vi.fn(), deleteTourRoom: vi.fn() }));
vi.mock('../../components/scene/editor/imageFile', async (orig) => ({
  ...(await orig<typeof import('../../components/scene/editor/imageFile')>()),
  readImageDimensions: (f: File) => Promise.resolve(f.name.startsWith('photo') ? { width: 4000, height: 3000 } : { width: 4096, height: 2048 }),
}));

import * as api from '../data/tourRoomsApi';
import type { TourRoom } from '../domain/tourRooms';
import { UnitTourRoomsSection } from '../editor';

const UNIT = { id: 'u1' } as DashboardUnit;
const rooms: TourRoom[] = [
  { id: 'r1', kind: 'living_room', url: 'https://x.test/a.jpg', width: 4096, height: 2048 },
  { id: 'r2', kind: 'bedroom', url: 'https://x.test/b.jpg', width: 4096, height: 2048 },
];
const onUnit = vi.fn();
const show = (props: Partial<React.ComponentProps<typeof UnitTourRoomsSection>> = {}) =>
  render(
    <ConfirmationProvider>
      <UnitTourRoomsSection developmentId="d1" unitId="u1" rooms={rooms} canUpload canRemove onUnit={onUnit} {...props} />
    </ConfirmationProvider>
  );
const jpg = (name: string) => new File(['x'], name, { type: 'image/jpeg' });

describe('UnitTourRoomsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.addTourRoom).mockResolvedValue({ unit: UNIT });
    vi.mocked(api.saveTourRooms).mockResolvedValue({ unit: UNIT });
    vi.mocked(api.deleteTourRoom).mockResolvedValue({ unit: UNIT });
  });

  it('uploads the panoramas one by one with their room guessed, and says what is wrong with an ordinary photo', async () => {
    show({ rooms: [] });
    await userEvent.upload(screen.getByLabelText('Add 360° pictures'), [jpg('kitchen.jpg'), jpg('photo.jpg'), jpg('bathroom.jpg')]);
    await waitFor(() => expect(api.addTourRoom).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.addTourRoom).mock.calls.map((c) => c[2].kind)).toEqual(['kitchen', 'bathroom']);
    expect(await screen.findByRole('alert')).toHaveTextContent(/photo\.jpg.*twice as wide as high/);
    expect(onUnit).toHaveBeenCalledWith(UNIT);
  });

  it('refuses more rooms than a tour can have', async () => {
    show({ rooms: Array.from({ length: 19 }, (_, i) => ({ ...rooms[0], id: `r${i}` })) });
    await userEvent.upload(screen.getByLabelText('Add 360° pictures'), [jpg('a.jpg'), jpg('b.jpg')]);
    expect(await screen.findByRole('alert')).toHaveTextContent('at most 20 rooms');
    expect(api.addTourRoom).not.toHaveBeenCalled();
  });

  it('saves a room’s kind, its own name and the order', async () => {
    show();
    await userEvent.selectOptions(screen.getByLabelText(/^Which room: Bedroom/), 'office');
    await waitFor(() => expect(api.saveTourRooms).toHaveBeenLastCalledWith('d1', 'u1', [rooms[0], { ...rooms[1], kind: 'office' }]));
    const name = screen.getByLabelText(/^Own name for: Bedroom/);
    await waitFor(() => expect(name).toBeEnabled());
    fireEvent.change(name, { target: { value: ' Guest room ' } });
    fireEvent.blur(name);
    await waitFor(() => expect(api.saveTourRooms).toHaveBeenLastCalledWith('d1', 'u1', [rooms[0], { ...rooms[1], name: 'Guest room' }]));
    const up = screen.getByRole('button', { name: 'Move up: Bedroom' });
    await waitFor(() => expect(up).toBeEnabled());
    await userEvent.click(up);
    await waitFor(() => expect(api.saveTourRooms).toHaveBeenLastCalledWith('d1', 'u1', [rooms[1], rooms[0]]));
  });

  it('asks before removing a room', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Remove: Bedroom' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remove room' }));
    await waitFor(() => expect(api.deleteTourRoom).toHaveBeenCalledWith('d1', 'u1', 'r2'));
  });

  it('asks for a floor plan before rooms can be placed, and shows a viewer nothing to change', () => {
    const { unmount } = show();
    expect(screen.getByText(/floor plan above first/)).toBeInTheDocument();
    unmount();
    show({ canUpload: false, canRemove: false });
    expect(screen.queryByLabelText('Add 360° pictures')).toBeNull();
    expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull();
  });
});
