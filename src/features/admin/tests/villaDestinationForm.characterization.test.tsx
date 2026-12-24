/**
 * Markup snapshots of the villa-destination editor before its split (its
 * behaviour is covered by src/tests/VillaDestinationForm.test.tsx).
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import VillaDestinationForm from '@/src/features/admin/presentation/components/VillaDestinationForm';
import { emptyDraft, type DestinationDraft } from '@/src/features/admin/domain/villaDestinationDraft';

vi.mock('@/src/infrastructure/api/httpClient', () => ({ uploadRequest: vi.fn() }));
vi.mock('@/src/features/seller/presentation/components/MapLocationPicker', () => ({
  default: (p: { lat: number; lng: number; zoom?: number; address?: string; country?: string; title?: string }) => (
    <div data-testid="map-picker" data-centre={`${p.lat},${p.lng}`} data-zoom={p.zoom} data-address={p.address} data-country={p.country} data-title={p.title} />
  ),
}));

const render2 = (over: Partial<DestinationDraft>, saving = false) =>
  render(<VillaDestinationForm draft={{ ...emptyDraft(0), ...over }} saving={saving} onChange={vi.fn()} onCancel={vi.fn()} onSave={vi.fn()} />);

describe('VillaDestinationForm (markup)', () => {
  it('an existing, pinned destination with its own photo and credit', () => {
    render2({ _id: 'd1', name: 'Ksamil', query: 'Ksamil', country: 'Albania', lat: '39.768300', lng: '20.002800', zoom: '13',
      imageUrl: 'https://cdn.example.test/ksamil.jpg', imageCredit: 'Photo by Jane', imageCity: 'Tirana', imageCountry: 'Albania', displayOrder: '3', isActive: true });
    expect(document.body.innerHTML).toMatchSnapshot();
  });

  it('a new destination: no pin, so the map is open, and the save is blocked', async () => {
    render2({ name: '', country: 'Montenegro' }, true);
    await screen.findByTestId('map-picker');
    expect(document.body.innerHTML).toMatchSnapshot();
  });
});
