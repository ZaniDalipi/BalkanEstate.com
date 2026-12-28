import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, userEvent, waitFor } from '@/src/tests/test-utils';
import { ConfirmationProvider } from '@/src/shared/hooks/useConfirmation';

vi.mock('react-i18next', async () => (await import('@/src/features/developments/components/public/explorer/__tests__/i18nMock')).default);
const upload = vi.hoisted(() => vi.fn());
vi.mock('../data/listingTourApi', () => ({ uploadListingPanorama: upload }));
vi.mock('@/src/shared/utils/imageDimensions', () => ({
  readImageDimensions: (f: File) => Promise.resolve(f.name.startsWith('photo') ? { width: 4000, height: 3000 } : { width: 4096, height: 2048 }),
}));
vi.mock('../components/FloorPlanPhotoPlacer', () => ({
  default: ({ floors, photos, onSave, onClose }: { floors: unknown[]; photos: unknown[]; onSave: (s: unknown[]) => void; onClose: () => void }) => (
    <button type="button" onClick={() => { onSave(photos.map(() => ({ x: 10, y: 20, angle: 30, floor: 1 }))); onClose(); }}>{`placer on ${floors.length} floors`}</button>
  ),
}));

import { ListingTourSection } from '../presentation/components/ListingTourSection';
import { useListingTour, type ListingTour } from '../presentation/hooks/useListingTour';

let tour: ListingTour;
const onLinkChange = vi.fn();
const Form: React.FC<{ floors?: { url: string; label: string }[]; error?: string }> = ({ floors = [], error }) => {
  tour = useListingTour();
  return (
    <ConfirmationProvider>
      <ListingTourSection link="" onLinkChange={onLinkChange} tour={tour} floors={floors} error={error} />
    </ConfirmationProvider>
  );
};
const jpg = (name: string) => new File(['x'], name, { type: 'image/jpeg' });
const picker = () => screen.getByLabelText('Add 360° pictures');

describe('the listing form’s 360° tour', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    let n = 0;
    upload.mockImplementation(async () => ({ url: `https://x.test/${++n}.jpg`, publicId: `key-${n}`, width: 4096, height: 2048 }));
  });

  it('offers pictures and a link side by side', async () => {
    render(<Form />);
    expect(picker()).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('360° Tour URL'), 'h');
    expect(onLinkChange).toHaveBeenCalled();
  });

  it('uploads each picture, guesses its room and says what is wrong with an ordinary photo', async () => {
    render(<Form />);
    await userEvent.upload(picker(), [jpg('kitchen.jpg'), jpg('photo.jpg'), jpg('bathroom.jpg')]);
    await waitFor(() => expect(tour.rooms.map((r) => [r.publicId, r.kind])).toEqual([['key-1', 'kitchen'], ['key-2', 'bathroom']]));
    expect(await screen.findByRole('alert')).toHaveTextContent(/photo\.jpg.*twice as wide as high/);
    expect(screen.getByLabelText('Which room: Kitchen')).toBeInTheDocument();
  });

  it('says why the server refused a picture, in the reader’s words', async () => {
    upload.mockRejectedValue(Object.assign(new Error('nope'), { code: 'STORAGE_NOT_CONFIGURED', statusCode: 503 }));
    render(<Form />);
    await userEvent.upload(picker(), jpg('kitchen.jpg'));
    expect(await screen.findByRole('alert')).toHaveTextContent('kitchen.jpg: Picture uploads are not available right now');
    expect(tour.uploading).toBe(false);
  });

  it('puts the rooms on the floor plans, and takes them off when their plan goes', async () => {
    const { rerender } = render(<Form />);
    await userEvent.upload(picker(), jpg('kitchen.jpg'));
    expect(await screen.findByText(/Add a floor plan above/)).toBeInTheDocument();
    rerender(<Form floors={[{ url: 'a', label: 'Ground' }, { url: 'b', label: 'Attic' }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Rooms on the plan: 0 of 1' }));
    await userEvent.click(await screen.findByRole('button', { name: 'placer on 2 floors' }));
    await waitFor(() => expect(tour.rooms[0].spot).toEqual({ x: 10, y: 20, angle: 30, floor: 1 }));
    React.act(() => tour.remapFloors((f) => (f === 0 ? null : f - 1)));
    expect(tour.rooms[0].spot).toEqual({ x: 10, y: 20, angle: 30 });
    React.act(() => tour.remapFloors(() => null));
    expect(tour.rooms[0].spot).toBeUndefined();
  });

  it('removes a room after asking, and shows what the form says about the tour', async () => {
    render(<Form error="Your 360° pictures are still uploading." />);
    expect(screen.getByText(/still uploading/)).toBeInTheDocument();
    await userEvent.upload(picker(), jpg('kitchen.jpg'));
    await userEvent.click(await screen.findByRole('button', { name: 'Remove: Kitchen' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remove room' }));
    await waitFor(() => expect(tour.rooms).toEqual([]));
  });
});
