/**
 * Characterization of the villa-destinations manager before its split:
 * loading, the list with the "new built-in places" note, the empty list and
 * the load error (snapshots), and the requests behind add, edit, save,
 * delete, import and photo upload.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AdminVillaDestination } from '@/src/features/admin/data/villaDestinationAdminApi';
import type { DestinationDraft } from '@/src/features/admin/domain/villaDestinationDraft';

const api = vi.hoisted(() => ({
  getAdminVillaDestinations: vi.fn(),
  createVillaDestination: vi.fn(),
  updateVillaDestination: vi.fn(),
  deleteVillaDestination: vi.fn(),
  importDefaultVillaDestinations: vi.fn(),
  uploadVillaDestinationImage: vi.fn(),
}));
vi.mock('@/src/features/admin/data/villaDestinationAdminApi', () => api);
vi.mock('@/src/features/admin/presentation/components/VillaDestinationForm', () => ({
  default: ({ draft, onSave, onCancel, onChange, saving }: {
    draft: DestinationDraft; onSave: (d: DestinationDraft) => void; onCancel: () => void;
    onChange: (d: DestinationDraft) => void; saving: boolean;
  }) => (
    <div data-testid="form" data-saving={String(saving)}>
      <pre>{JSON.stringify(draft)}</pre>
      <button type="button" onClick={() => onSave(draft)}>form-save</button>
      <button type="button" onClick={() => onChange({ ...draft, lat: 'north' })}>form-break-lat</button>
      <button type="button" onClick={onCancel}>form-cancel</button>
    </div>
  ),
}));

import VillaDestinationsManager from '@/src/features/admin/presentation/components/VillaDestinationsManager';

const budva: AdminVillaDestination = {
  _id: 'd1', name: 'Budva', query: 'Budva', country: 'Montenegro', lat: 42.2911, lng: 18.84, zoom: 12,
  displayOrder: 0, isActive: true, imageUrl: 'https://cdn.example.test/d1/original.jpg', imagePublicId: 'd1',
} as AdminVillaDestination;
const rugova: AdminVillaDestination = {
  _id: 'd2', name: 'Rugova', query: 'Rugova', country: 'Kosovo', lat: 42.7, lng: 20.1, zoom: 11, displayOrder: 1,
  isActive: false, imageCity: 'Peja',
} as AdminVillaDestination;

const renderIt = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><VillaDestinationsManager /></QueryClientProvider>);
};

describe('VillaDestinationsManager (characterization)', () => {
  beforeEach(() => {
    Object.values(api).forEach(f => f.mockReset());
    api.getAdminVillaDestinations.mockResolvedValue({ destinations: [budva, rugova] });
  });
  afterEach(() => vi.restoreAllMocks());

  it('loading', () => {
    api.getAdminVillaDestinations.mockReturnValue(new Promise(() => {}));
    const { container } = renderIt();
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('the list with the note about built-in places not imported yet', async () => {
    const { container } = renderIt();
    await screen.findAllByText('admin:villaDestinations.edit');
    expect(screen.getByText('admin:villaDestinations.newAvailable')).toBeTruthy();
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('the empty list', async () => {
    api.getAdminVillaDestinations.mockResolvedValue({ destinations: [] });
    const { container } = renderIt();
    await screen.findByText('admin:villaDestinations.empty');
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('the load error', async () => {
    api.getAdminVillaDestinations.mockRejectedValue(new Error('down'));
    const { container } = renderIt();
    await screen.findByRole('alert');
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('add opens an empty draft ordered after the rows; cancel closes it', async () => {
    renderIt();
    await screen.findAllByText('admin:villaDestinations.edit');
    fireEvent.click(screen.getByText('admin:villaDestinations.add', { exact: false }));
    expect(JSON.parse(screen.getByTestId('form').textContent!.replace(/form-save.*$/, ''))).toMatchObject({ displayOrder: '2', name: '' });
    fireEvent.click(screen.getByText('form-cancel'));
    expect(screen.queryByTestId('form')).toBeNull();
  });

  it('edit fills the draft as strings, and save sends the trimmed body then shows the notice', async () => {
    api.updateVillaDestination.mockResolvedValue({});
    renderIt();
    await screen.findAllByText('admin:villaDestinations.edit');
    fireEvent.click(screen.getAllByText('admin:villaDestinations.edit')[1]);
    expect(screen.getByTestId('form').querySelector('pre')!.textContent).toBe(JSON.stringify({
      ...rugova, lat: '42.7', lng: '20.1', zoom: '11', displayOrder: '1', imageCity: 'Peja', imageCountry: '',
      imageUrl: '', imagePublicId: '', imageCredit: '', imageCreditUrl: '',
    }));
    fireEvent.click(screen.getByText('form-save'));
    await screen.findByText('admin:villaDestinations.saved');
    expect(api.updateVillaDestination).toHaveBeenCalledWith('d2', {
      name: 'Rugova', query: 'Rugova', country: 'Kosovo', imageUrl: undefined, imagePublicId: undefined, imageCredit: '',
      imageCreditUrl: '', imageCity: 'Peja', imageCountry: undefined, lat: 42.7, lng: 20.1, zoom: 11, displayOrder: 1, isActive: false,
    });
    expect(screen.queryByTestId('form')).toBeNull();
  });

  it('an invalid draft is refused inline without a request; a server refusal shows its message', async () => {
    api.updateVillaDestination.mockRejectedValue(new Error('Latitude out of range'));
    renderIt();
    await screen.findAllByText('admin:villaDestinations.edit');
    fireEvent.click(screen.getAllByText('admin:villaDestinations.edit')[0]);
    fireEvent.click(screen.getByText('form-break-lat'));
    fireEvent.click(screen.getByText('form-save'));
    expect(screen.getByRole('alert').textContent).toBe('Latitude and longitude must be numbers');
    expect(api.updateVillaDestination).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByText('admin:villaDestinations.edit')[0]);
    fireEvent.click(screen.getByText('form-save'));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Latitude out of range'));
    expect(screen.getByTestId('form')).toBeTruthy();
  });

  it('delete asks first and removes the row', async () => {
    api.deleteVillaDestination.mockResolvedValue({ message: 'ok' });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    renderIt();
    await screen.findAllByText('admin:villaDestinations.edit');
    fireEvent.click(screen.getAllByText('admin:villaDestinations.delete')[0]);
    expect(api.deleteVillaDestination).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByText('admin:villaDestinations.delete')[0]);
    await waitFor(() => expect(api.deleteVillaDestination).toHaveBeenCalledWith('d1'));
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('import brings in the built-in places and reports the counts', async () => {
    api.importDefaultVillaDestinations.mockResolvedValue({ imported: 3, skipped: 2 });
    renderIt();
    await screen.findAllByText('admin:villaDestinations.edit');
    fireEvent.click(screen.getByText('admin:villaDestinations.importNew'));
    await screen.findByText('admin:villaDestinations.imported');
    expect(api.importDefaultVillaDestinations).toHaveBeenCalledTimes(1);
  });

  it('a photo uploads, is saved on the row and announced', async () => {
    api.uploadVillaDestinationImage.mockResolvedValue({ url: 'https://cdn.example.test/new.jpg', publicId: 'new' });
    api.updateVillaDestination.mockResolvedValue({});
    const { container } = renderIt();
    await screen.findAllByText('admin:villaDestinations.edit');
    const file = new File(['x'], 'p.jpg', { type: 'image/jpeg' });
    await act(async () => {
      fireEvent.change(container.querySelectorAll('input[type="file"]')[1], { target: { files: [file] } });
    });
    await screen.findByText('admin:villaDestinations.imageUpdated');
    const form = api.uploadVillaDestinationImage.mock.calls[0][0] as FormData;
    expect(form.get('image')).toBe(file);
    expect(api.updateVillaDestination).toHaveBeenCalledWith('d2', { imageUrl: 'https://cdn.example.test/new.jpg', imagePublicId: 'new' });
  });
});
