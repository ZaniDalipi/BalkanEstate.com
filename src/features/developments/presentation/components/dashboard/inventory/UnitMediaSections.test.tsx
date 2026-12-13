import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, userEvent } from '@/src/tests/test-utils';
import { ConfirmationProvider } from '@/src/shared/hooks/useConfirmation';
import { NotificationProvider } from '@/src/shared/hooks/useNotification';
import type { DashboardUnit } from '../../../../domain/types';

vi.mock('../../../../data/developmentsApi', () => ({
  updateUnit: vi.fn(),
  deleteUnit: vi.fn(),
  bulkUpdateUnits: vi.fn(),
  downloadUnitsCsv: vi.fn(),
  uploadUnitFloorplan: vi.fn(),
  deleteUnitFloorplan: vi.fn(),
  uploadUnitGallery: vi.fn(),
  deleteUnitGalleryImage: vi.fn(),
  setUnitGallerySpots: vi.fn(),
}));

// The placer itself is the listing editor's (tested there); here a stub that places photo 2.
vi.mock('@/src/features/seller/presentation/components/FloorPlanPhotoPlacer', () => ({
  default: ({ photos, onSave, onClose }: { photos: { url: string; floorplanSpot?: unknown }[]; onSave: (s: unknown[]) => void; onClose: () => void }) => (
    <button
      type="button"
      onClick={() => {
        onSave(photos.map((p, i) => (i === 1 ? { x: 40, y: 60, angle: 180 } : p.floorplanSpot)));
        onClose();
      }}
    >
      stub-place
    </button>
  ),
}));

import * as api from '../../../../data/developmentsApi';
import { UnitMediaSections } from './UnitMediaSections';

const UNIT: DashboardUnit = {
  id: 'u1',
  developmentId: 'dev1',
  buildingId: 'b1',
  floorId: 'f1',
  unitNumber: 'A1',
  unitType: 'apartment',
  availability: 'available',
  effectiveAvailability: 'available',
  availabilitySource: 'unit',
  listingIds: [],
  linkedListings: [],
  floorplan: { url: 'https://img.example/fp.jpg' },
  gallery: [{ url: 'https://img.example/g1.jpg' }, { url: 'https://img.example/g2.jpg' }],
};

const renderMedia = (role?: string, unit: DashboardUnit = UNIT) =>
  render(
    <NotificationProvider>
      <ConfirmationProvider>
        <UnitMediaSections developmentId="dev1" unit={unit} role={role} />
      </ConfirmationProvider>
    </NotificationProvider>
  );

const image = (name: string, type = 'image/jpeg') => new File(['x'], name, { type });
/** The confirmation modal's confirm button is the last one carrying the label. */
const confirmLast = async (name: string) => {
  const buttons = await screen.findAllByRole('button', { name });
  await userEvent.click(buttons[buttons.length - 1]);
};

describe('UnitMediaSections', () => {
  beforeEach(() => vi.clearAllMocks());

  it('uploads picked photos and shows the returned gallery', async () => {
    vi.mocked(api.uploadUnitGallery).mockResolvedValue({
      unit: { ...UNIT, gallery: [...UNIT.gallery!, { url: 'https://img.example/g3.jpg' }] },
    });
    renderMedia();
    expect(screen.getAllByRole('img', { name: 'inventory.gallery.alt' })).toHaveLength(2);
    const files = [image('a.jpg'), image('b.png', 'image/png')];
    await userEvent.upload(screen.getByLabelText('inventory.gallery.add'), files);
    await waitFor(() => expect(api.uploadUnitGallery).toHaveBeenCalledWith('dev1', 'u1', files));
    await waitFor(() => expect(screen.getAllByRole('img', { name: 'inventory.gallery.alt' })).toHaveLength(3));
  });

  it('rejects an unsupported file type without calling the API', async () => {
    renderMedia();
    await userEvent.upload(screen.getByLabelText('inventory.gallery.add'), [image('a.gif', 'image/gif')], { applyAccept: false });
    expect(await screen.findByRole('alert')).toHaveTextContent('inventory.gallery.badType');
    expect(api.uploadUnitGallery).not.toHaveBeenCalled();
  });

  it('removes a photo by index after confirmation', async () => {
    vi.mocked(api.deleteUnitGalleryImage).mockResolvedValue({ unit: { ...UNIT, gallery: [UNIT.gallery![0]] } });
    renderMedia();
    await userEvent.click(screen.getAllByRole('button', { name: 'inventory.gallery.remove' })[1]);
    await confirmLast('inventory.gallery.removeConfirm');
    await waitFor(() => expect(api.deleteUnitGalleryImage).toHaveBeenCalledWith('dev1', 'u1', 1));
    await waitFor(() => expect(screen.getAllByRole('img', { name: 'inventory.gallery.alt' })).toHaveLength(1));
  });

  it('removes the floor plan after confirmation', async () => {
    vi.mocked(api.deleteUnitFloorplan).mockResolvedValue({ unit: { ...UNIT, floorplan: undefined } });
    renderMedia();
    await userEvent.click(screen.getByRole('button', { name: 'inventory.floorplan.remove' }));
    await confirmLast('inventory.floorplan.remove');
    await waitFor(() => expect(api.deleteUnitFloorplan).toHaveBeenCalledWith('dev1', 'u1'));
    expect(await screen.findByText('inventory.floorplan.none')).toBeInTheDocument();
  });

  it('hides remove controls without unit.manage and upload without media.upload', () => {
    renderMedia('sales_agent');
    expect(screen.queryByRole('button', { name: 'inventory.gallery.remove' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'inventory.floorplan.remove' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('inventory.gallery.add')).not.toBeInTheDocument();
  });

  it('places photos on the floor plan and sends only the changed spot', async () => {
    vi.mocked(api.setUnitGallerySpots).mockResolvedValue({
      unit: { ...UNIT, gallery: [UNIT.gallery![0], { ...UNIT.gallery![1], floorplanSpot: { x: 40, y: 60, angle: 180 } }] },
    });
    renderMedia('owner');
    await userEvent.click(screen.getByRole('button', { name: /createListing\.photoSpots\.start/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'stub-place' }));
    await waitFor(() =>
      expect(api.setUnitGallerySpots).toHaveBeenCalledWith('dev1', 'u1', [{ url: 'https://img.example/g2.jpg', spot: { x: 40, y: 60, angle: 180 } }])
    );
  });

  it('offers placing only when the unit has a floor plan', async () => {
    vi.mocked(api.deleteUnitFloorplan).mockResolvedValue({ unit: { ...UNIT, floorplan: undefined } });
    renderMedia('owner');
    expect(screen.getByRole('button', { name: /createListing\.photoSpots\.start/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'inventory.floorplan.remove' }));
    await confirmLast('inventory.floorplan.remove');
    await waitFor(() => expect(screen.queryByRole('button', { name: /createListing\.photoSpots\.start/ })).not.toBeInTheDocument());
  });

  describe('placing photos from the moment there is a plan', () => {
    const START = /createListing\.photoSpots\.start/;

    it('with a plan and no photos: asks for photos, then opens the placer once they are uploaded', async () => {
      const bare = { ...UNIT, gallery: [] };
      vi.mocked(api.uploadUnitGallery).mockResolvedValue({ unit: { ...bare, gallery: [{ url: 'https://img.example/n.jpg' }] } });
      renderMedia('owner', bare);
      const input = screen.getByLabelText('inventory.gallery.add') as HTMLInputElement;
      const opened = vi.spyOn(input, 'click');
      await userEvent.click(screen.getByRole('button', { name: START }));
      expect(opened).toHaveBeenCalled();
      await userEvent.upload(input, [image('n.jpg')]);
      expect(await screen.findByRole('button', { name: 'stub-place' })).toBeInTheDocument();
    });

    it('offers placing as soon as a plan is picked, uploading it before the placer opens', async () => {
      const noPlan = { ...UNIT, floorplan: undefined };
      vi.mocked(api.uploadUnitFloorplan).mockResolvedValue({ unit: { ...noPlan, floorplan: { url: 'https://img.example/new-plan.jpg' } } });
      renderMedia('owner', noPlan);
      expect(screen.queryByRole('button', { name: START })).not.toBeInTheDocument();
      const plan = image('plan.jpg');
      await userEvent.upload(screen.getByLabelText('inventory.floorplan.choose'), plan);
      await userEvent.click(await screen.findByRole('button', { name: START }));
      await waitFor(() => expect(api.uploadUnitFloorplan).toHaveBeenCalledWith('dev1', 'u1', plan));
      expect(await screen.findByRole('button', { name: 'stub-place' })).toBeInTheDocument();
    });

    it('says why when the plan cannot be uploaded, and does not open the placer', async () => {
      const noPlan = { ...UNIT, floorplan: undefined };
      vi.mocked(api.uploadUnitFloorplan).mockRejectedValue(new Error('upload failed'));
      renderMedia('owner', noPlan);
      await userEvent.upload(screen.getByLabelText('inventory.floorplan.choose'), image('plan.jpg'));
      await userEvent.click(await screen.findByRole('button', { name: START }));
      expect(await screen.findByRole('alert')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'stub-place' })).not.toBeInTheDocument();
    });
  });
});
