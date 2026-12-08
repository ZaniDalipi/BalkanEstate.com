import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TabletPhotoCarousel } from './TabletPhotoCarousel';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_k: string, fallback: string) => fallback }) }));
vi.mock('@/config/mediaConfig', () => ({ optimizeImageUrl: (url: string) => url, imageSrcSet: () => '' }));

const photos = ['https://img/a.jpg', 'https://img/b.jpg', 'https://img/c.jpg'];
const shown = () => screen.getByRole('img').getAttribute('src');

describe('TabletPhotoCarousel', () => {
  it('pages through the photos with the arrows without opening the listing', () => {
    const open = vi.fn();
    render(<div onClick={open}><TabletPhotoCarousel photos={photos} alt="Villa" /></div>);
    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(shown()).toBe(photos[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }));
    expect(shown()).toBe(photos[2]);
    expect(open).not.toHaveBeenCalled();
  });

  it('turns to the next photo on a swipe to the left', () => {
    render(<TabletPhotoCarousel photos={photos} alt="Villa" />);
    const surface = screen.getByRole('img').parentElement!;
    fireEvent.touchStart(surface, { targetTouches: [{ clientX: 200, clientY: 10 }] });
    fireEvent.touchMove(surface, { targetTouches: [{ clientX: 100, clientY: 12 }] });
    fireEvent.touchEnd(surface);
    expect(shown()).toBe(photos[1]);
  });

  it('shows no controls for a single photo', () => {
    render(<TabletPhotoCarousel photos={photos.slice(0, 1)} alt="Villa" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
