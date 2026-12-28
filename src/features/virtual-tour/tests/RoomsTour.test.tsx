import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', async () => (await import('@/src/features/developments/components/public/explorer/__tests__/i18nMock')).default);
const nav = vi.hoisted(() => ({ navigate: vi.fn(), goBack: vi.fn() }));
vi.mock('@/src/app/router/navigation', () => nav);
const renderer = vi.hoisted(() => ({ resize: vi.fn(), enter: vi.fn(), sharpen: vi.fn(), mix: vi.fn(), draw: vi.fn(), dispose: vi.fn() }));
const webgl = vi.hoisted(() => ({ on: true }));
vi.mock('../presentation/webgl/panoramaRenderer', () => ({ createPanoramaRenderer: () => (webgl.on ? renderer : null) }));
const load = vi.hoisted(() => vi.fn());
vi.mock('../data/panoramaPictures', () => ({ loadPanorama: load, panoramaSources: (url: string) => ({ quick: `quick-${url}`, sharp: url }) }));

import { RoomsTour } from '..';
import type { TourRoom } from '../domain/tourRooms';

const rooms: TourRoom[] = [
  { id: 'r1', kind: 'living_room', url: 'living.jpg', width: 4096, height: 2048, spot: { x: 20, y: 50, angle: 90 } },
  { id: 'r2', kind: 'kitchen', url: 'kitchen.jpg', width: 4096, height: 2048, spot: { x: 80, y: 50, angle: 0 } },
];
const plans = [{ url: 'plan.png' }];
const show = (url: string, props: Partial<React.ComponentProps<typeof RoomsTour>> = {}) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <RoomsTour rooms={rooms} plans={plans} title="Apartment A1 · 64 m²" {...props} />
    </MemoryRouter>
  );

describe('a home’s own 360° tour', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    webgl.on = true;
    load.mockResolvedValue({ naturalWidth: 10 });
  });

  it('offers the tour and each room, and opens it in the address', () => {
    show('/developments/x?unit=u1');
    fireEvent.click(screen.getByRole('button', { name: /Open the 360° tour/ }));
    expect(nav.navigate).toHaveBeenCalledWith('/developments/x?unit=u1&tour=1', expect.objectContaining({ inPage: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Kitchen' }));
    expect(nav.navigate).toHaveBeenLastCalledWith('/developments/x?unit=u1&tour=r2', expect.anything());
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a placeholder while only the number of rooms is known', () => {
    const { container } = show('/x?tour=1', { rooms: undefined });
    expect(container.querySelector('.animate-shimmer')).toBeTruthy();
  });

  it('opens on the shared room, and goes to another from the list and from the plan', async () => {
    const onOpenChange = vi.fn();
    show('/x?tour=r2', { onOpenChange });
    const dialog = await screen.findByRole('dialog', { name: /360° tour: Apartment A1/ });
    expect(onOpenChange).toHaveBeenCalledWith(true);
    await waitFor(() => expect(renderer.enter).toHaveBeenCalledTimes(1));
    expect(renderer.enter).toHaveBeenLastCalledWith(expect.anything(), 0, 0);
    expect(renderer.sharpen).toHaveBeenCalled();

    const list = within(dialog).getByRole('navigation', { name: 'Rooms' });
    expect(within(list).getByRole('button', { name: 'Kitchen' })).toHaveAttribute('aria-current', 'true');
    fireEvent.click(within(list).getByRole('button', { name: 'Living room' }));
    await waitFor(() => expect(renderer.enter).toHaveBeenCalledTimes(2));

    const plan = within(dialog).getByRole('group', { name: 'Floor plan' });
    const picture = plan.querySelector('img')!;
    Object.defineProperties(picture, { naturalWidth: { value: 800 }, naturalHeight: { value: 400 } });
    fireEvent.load(picture);
    expect(within(plan).getByTestId('view-cone')).toBeInTheDocument();
    fireEvent.click(within(plan).getByRole('button', { name: 'Kitchen' }));
    await waitFor(() => expect(renderer.enter).toHaveBeenCalledTimes(3));
  });

  it('closes with Back and with Esc', async () => {
    show('/x?unit=u1&tour=1');
    fireEvent.click(await screen.findByRole('button', { name: 'Back' }));
    expect(nav.navigate).toHaveBeenCalledWith('/x?unit=u1', expect.objectContaining({ replace: true }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(nav.navigate).toHaveBeenCalledTimes(2);
  });

  it('says when a room can’t be loaded and tries again', async () => {
    load.mockRejectedValue(new Error('offline'));
    show('/x?tour=1');
    expect(await screen.findByRole('alert')).toHaveTextContent('Living room');
    load.mockResolvedValue({ naturalWidth: 10 });
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(renderer.enter).toHaveBeenCalled();
  });

  it('shows the picture flat in a browser without WebGL', async () => {
    webgl.on = false;
    show('/x?tour=1');
    expect(await screen.findByText(/can’t show the room in 360°/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Living room' })).toBeInTheDocument();
  });

  it('has no plan when the home has none', async () => {
    show('/x?tour=1', { plans: undefined });
    await screen.findByRole('dialog');
    expect(screen.queryByRole('group', { name: 'Floor plan' })).toBeNull();
  });

  it('shows the plan of the floor one stands on, with the rooms on that floor', async () => {
    const upstairs: TourRoom = { id: 'r3', kind: 'bedroom', url: 'bed.jpg', width: 4096, height: 2048, spot: { x: 10, y: 10, angle: 0, floor: 1 } };
    show('/x?tour=1', { rooms: [...rooms, upstairs], plans: [{ url: 'ground.png', label: 'Ground floor' }, { url: 'attic.png', label: 'Attic' }] });
    const dialog = await screen.findByRole('dialog');
    const load800 = () => {
      const picture = within(dialog).getByRole('group', { name: 'Floor plan' }).querySelector('img')!;
      Object.defineProperties(picture, { naturalWidth: { value: 800 }, naturalHeight: { value: 400 } });
      fireEvent.load(picture);
    };
    load800();
    expect(within(dialog).getByText('Ground floor')).toBeInTheDocument();
    expect(within(within(dialog).getByRole('group', { name: 'Floor plan' })).queryByRole('button', { name: 'Bedroom' })).toBeNull();
    fireEvent.click(within(within(dialog).getByRole('navigation')).getByRole('button', { name: 'Bedroom' }));
    expect(await within(dialog).findByText('Attic')).toBeInTheDocument();
    load800();
    expect(within(within(dialog).getByRole('group', { name: 'Floor plan' })).getByRole('button', { name: 'Bedroom' })).toHaveAttribute('aria-current', 'location');
  });
});
