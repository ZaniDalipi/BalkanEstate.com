import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

/**
 * The "Reimagine this room" button in the photo viewer shows for our own
 * listing photos — on the media CDN (R2) or still on Cloudinary — and for
 * photos of imported feed listings when the viewer knows the listing (the
 * server fetches those on demand, checked against the listing, never stored).
 */
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, fallback?: string) => fallback ?? _key }),
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: true, currentUser: { id: 'u1' } }, dispatch: vi.fn() }),
}));
vi.mock('@/src/features/messaging', async (orig) => ({
  ...(await orig<object>()),
  createConversation: vi.fn(),
  sendChatMessage: vi.fn(),
  uploadChatImage: vi.fn(),
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn() }));

import ImageViewerModal from '../features/property-details/presentation/components/ImageViewerModal';

const show = (url: string, propertyId?: string) =>
  render(<ImageViewerModal images={[{ url, tag: 'living_room' }]} startIndex={0} onClose={() => undefined} propertyId={propertyId} />);

describe('Reimagine button', () => {
  it('shows for a photo on our media CDN (R2)', () => {
    show('https://media.test/users/zani_1/listings/flat_2/photos/0mv42zfqkbe42b477/original.jpg');
    expect(screen.getByRole('button', { name: 'Reimagine this room' })).toBeTruthy();
  });

  it('has an icon, the only thing phones show of it (the label is hidden there)', () => {
    show('https://media.test/users/zani_1/listings/flat_2/photos/0mv42zfqkbe42b477/original.jpg');
    expect(screen.getByRole('button', { name: 'Reimagine this room' }).querySelector('img')).not.toBeNull();
  });

  it('shows for a photo on an R2 public bucket address (r2.dev)', () => {
    show('https://pub-85ad6e6f9bd346a89e1a2f78704b85b0.r2.dev/users/69a95232/listings/6acbc388/photos/0mv42zfqkbe42b477/original.jpg');
    expect(screen.getByRole('button', { name: 'Reimagine this room' })).toBeTruthy();
  });

  it('shows for a photo still on Cloudinary', () => {
    show('https://res.cloudinary.com/dh8tbq8wy/image/upload/v1/balkan-estate/listings/p1.jpg');
    expect(screen.getByRole('button', { name: 'Reimagine this room' })).toBeTruthy();
  });

  it('shows for an external feed photo of a listing', () => {
    show('https://feeds.example.com/photos/123/living.jpg', '64b7f0c2a1b2c3d4e5f60718');
    expect(screen.getByRole('button', { name: 'Reimagine this room' })).toBeTruthy();
  });

  it('shows for an external photo of a development or an import draft', () => {
    const url = 'https://feeds.example.com/photos/123/living.jpg';
    const { unmount } = render(
      <ImageViewerModal images={[{ url, tag: 'other' }]} startIndex={0} onClose={() => undefined} photoOwner={{ kind: 'development', id: 'dev1' }} />
    );
    expect(screen.getByRole('button', { name: 'Reimagine this room' })).toBeTruthy();
    unmount();
    render(<ImageViewerModal images={[{ url, tag: 'other' }]} startIndex={0} onClose={() => undefined} photoOwner={{ kind: 'draft', id: 'draft1' }} />);
    expect(screen.getByRole('button', { name: 'Reimagine this room' })).toBeTruthy();
  });

  it('does not show for an external photo outside a listing, even with our folder layout', () => {
    show('https://feeds.example.com/users/a/listings/b/photos/c/original.jpg');
    expect(screen.queryByRole('button', { name: 'Reimagine this room' })).toBeNull();
  });
});
