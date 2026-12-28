/** A listing's own 360° rooms: to and from the server, and on its page. */
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', async () => (await import('@/src/features/developments/components/public/explorer/__tests__/i18nMock')).default);

import { ListingTour } from '@/src/features/property-details/components/ListingTour';
import { transformBackendProperty, transformToBackendProperty } from '@/src/features/properties/api/propertyApi';
import type { Property } from '@/types';

const room = { id: 'r1', kind: 'kitchen' as const, url: 'https://x.test/k.jpg', publicId: 'key', width: 4096, height: 2048, spot: { x: 1, y: 2, angle: 3, floor: 1 } };
const property = (extra: Partial<Property>) => ({ title: 'Flat', address: 'Street 1', ...extra }) as Property;
const show = (extra: Partial<Property>, loading = false) =>
  render(
    <MemoryRouter>
      <ListingTour property={property(extra)} loading={loading} />
    </MemoryRouter>
  );

describe('360° rooms of a listing', () => {
  it('are saved by picture, room and place only, and read back whole', () => {
    const body = transformToBackendProperty(property({ tourRooms: [room, { ...room, publicId: undefined }], virtualTour360Url: '' }));
    expect(body.tourRooms).toEqual([{ publicId: 'key', kind: 'kitchen', spot: room.spot }]);
    expect(body.hasVirtualTour360).toBe(true);
    expect(body.virtualTour360Url).toBe('');
    expect(transformBackendProperty({ tourRooms: [room] }).tourRooms).toEqual([room]);
  });

  it('go with the plan of every floor, whose storage keys are kept', () => {
    const floorplans = [{ url: 'https://x.test/a.png', label: 'Ground', publicId: 'a' }, { url: 'https://x.test/b.png', label: 'Attic', publicId: 'b' }];
    expect(transformToBackendProperty(property({ floorplans })).floorplans).toEqual(floorplans);
    expect(transformToBackendProperty(property({ floorplans: [] })).floorplans).toEqual([]);
    expect(transformToBackendProperty(property({}))).not.toHaveProperty('floorplans');
    expect(transformBackendProperty({ floorplans }).floorplans).toEqual(floorplans);
  });

  it('are left alone by a change that doesn’t know them, and removed by an empty list', () => {
    expect(transformToBackendProperty(property({}))).not.toHaveProperty('tourRooms');
    expect(transformToBackendProperty(property({ tourRooms: [] })).tourRooms).toEqual([]);
  });

  it('are offered on the page beside a link to a tour elsewhere', () => {
    show({ tourRooms: [room], virtualTour360Url: 'https://my.matterport.com/show/?m=1' });
    expect(screen.getByRole('button', { name: /Open the 360° tour/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /another site/ })).toHaveAttribute('href', 'https://my.matterport.com/show/?m=1');
  });

  it('shows a link alone, a placeholder while loading, and nothing without a tour or with a bad link', () => {
    const { unmount } = show({ virtualTour360Url: 'https://kuula.co/x' });
    expect(screen.getByRole('link', { name: /Open the 360° tour/ })).toBeInTheDocument();
    unmount();
    const loading = show({ hasVirtualTour360: true }, true);
    expect(loading.container.querySelector('.animate-shimmer')).toBeTruthy();
    loading.unmount();
    expect(show({ hasVirtualTour360: true }).container).toBeEmptyDOMElement();
    expect(show({ virtualTour360Url: 'javascript:alert(1)' }).container).toBeEmptyDOMElement();
  });
});
