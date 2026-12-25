/**
 * Characterization of the listing gallery before its split: the markup of the
 * photos view, the generated video, the external embeds and street view
 * (snapshots), the embed URL for each link form, the intro timers, skip and
 * mute, navigation (arrows, thumbnails, categories, auto-rotate, controlled
 * mode), the in-gallery ad, the overlay buttons, a failed photo, Instagram's
 * height message and the TikTok script. The shared test i18n renders keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';

vi.mock('@/src/features/promo', () => ({
  Slot: ({ dismiss }: { dismiss: { label: string; onDismiss: () => void } }) => (
    <button data-testid="gallery-ad" onClick={dismiss.onDismiss}>{dismiss.label}</button>
  ),
}));

import { PropertyGallery } from '@/src/features/property-details/presentation/components/listing/PropertyGallery';

const photo = (n: number) => `https://media.test/listing/p${n}/original.jpg`;
const base = {
  id: 'p1', imageUrl: photo(1), propertyType: 'apartment', listingType: 'sale', title: 'Sea view flat', address: 'Rruga 1',
  city: 'Durrës', country: 'Albania', price: 215000, beds: 2, baths: 1, sqft: 90, lat: 41.3, lng: 19.45,
  floorplans: [{ url: 'https://media.test/plan0.jpg' }, { url: 'https://media.test/plan1.jpg' }],
  images: [
    { url: photo(1), tag: 'living_room', floorplanSpot: { x: 20, y: 30, angle: 90, floor: 1 } },
    { url: photo(2), tag: 'kitchen' },
    { url: photo(3), tag: 'kitchen' },
    { url: photo(4), tag: 'bedroom' },
  ],
};
const listing = (over: object = {}) => ({ ...base, ...over }) as unknown as Property;
const noop = () => {};
const gallery = (property: Property, props: Partial<React.ComponentProps<typeof PropertyGallery>> = {}) =>
  <PropertyGallery property={property} onOpenEditor={noop} onOpenViewer={noop} {...props} />;
const counter = () => screen.queryByRole('status')?.textContent;
// The switch reports a choice two animation frames after the tap.
const pick = (key: string) => {
  fireEvent.click(screen.getAllByRole('tab', { name: key })[0]);
  act(() => { vi.advanceTimersByTime(50); });
};

describe('PropertyGallery (characterization)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); document.querySelectorAll('script[src*="tiktok"]').forEach(s => s.remove()); });

  it('photos: frame, slides, overlays, switches and the thumbnail strip', () => {
    const { container } = render(gallery(listing(), { onView3DMap: noop, onFavoriteClick: noop, isFavorited: true, onOpenFloorPlan: noop }));
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a generated video plays first, with its badge, mute and skip', () => {
    const { container } = render(gallery(listing({ hasGeneratedVideo: true, generatedVideoUrl: 'https://media.test/v.mp4', generatedVideoDuration: 4 })));
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('external embeds: a YouTube frame with its badge, a TikTok short link, an Instagram reel', () => {
    const { container, unmount } = render(gallery(listing({ tourUrl: 'https://youtu.be/dQw4w9WgXcQ' })));
    expect(container.innerHTML).toMatchSnapshot();
    unmount();
    const tiktok = render(gallery(listing({ videoUrl: 'https://vm.tiktok.com/ZMabc123/' })));
    expect(tiktok.container.innerHTML).toMatchSnapshot();
    tiktok.unmount();
    const insta = render(gallery(listing({ tourUrl: 'https://www.instagram.com/reels/C0deX/?igsh=1' })));
    expect(insta.container.innerHTML).toMatchSnapshot();
  });

  it.each([
    ['https://www.youtube.com/watch?feature=share&v=dQw4w9WgXcQ', 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1&enablejsapi=1'],
    ['https://youtube.com/shorts/dQw4w9WgXcQ?si=x', 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1&enablejsapi=1'],
    ['https://www.youtube.com/channel/abc', 'https://www.youtube.com/channel/abc'],
    ['https://player.vimeo.com/video/123', 'https://player.vimeo.com/video/123?autoplay=1&playsinline=1'],
    ['https://vimeo.com/channels/staff/456', 'https://player.vimeo.com/video/456?autoplay=1&playsinline=1'],
    ['https://vimeo.com/789/', 'https://player.vimeo.com/video/789?autoplay=1&playsinline=1'],
    ['https://www.tiktok.com/@the.agent/video/7001?lang=en', 'https://www.tiktok.com/player/v1/7001?music_info=0&description=0&autoplay=1&loop=1'],
    ['https://m.tiktok.com/v/7002.html', 'https://www.tiktok.com/player/v1/7002?music_info=0&description=0&autoplay=1&loop=1'],
    ['https://www.instagram.com/share/p/AbC_1/', 'https://www.instagram.com/p/AbC_1/embed/'],
    ['https://www.facebook.com/video.php?v=42', 'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fvideo.php%3Fv%3D42&show_text=false&autoplay=true'],
    ['https://www.facebook.com/share/v/Xy1/', 'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fshare%2Fv%2FXy1%2F&show_text=false&autoplay=true'],
    ['https://www.facebook.com/agency/videos/77/', 'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fagency%2Fvideos%2F77%2F&show_text=false&autoplay=true'],
    ['https://www.facebook.com/watch/?v=88', 'https://www.facebook.com/watch/?v=88'],
    ['https://fb.watch/q1w2/', 'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffb.watch%2Fq1w2%2F&show_text=false&autoplay=true'],
  ])('embeds %s as %s', (url, embed) => {
    const { container } = render(gallery(listing({ tourUrl: url })));
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe(embed);
  });

  it('a TikTok share link is a blockquote, and the embed script is added once', () => {
    render(gallery(listing({ tourUrl: 'https://www.tiktok.com/t/ZTabc/' })));
    expect(document.querySelector('blockquote.tiktok-embed')?.getAttribute('data-video-id')).toBe('ZTabc');
    expect(document.querySelectorAll('script[src="https://www.tiktok.com/embed.js"]')).toHaveLength(1);
  });

  it('a link that cannot be embedded shows no video at all', () => {
    render(gallery(listing({ tourUrl: 'https://example.test/tour.mp4' })));
    expect(screen.queryAllByRole('tab', { name: 'actions.video' })).toHaveLength(0);
    expect(document.querySelector('iframe')).toBeNull();
    expect(counter()).toBe('1 / 4');
  });

  it('the intro video gives way to the photos: a generated one after its length (at most 10 s), an embed after 10 s', () => {
    const tour = { virtualTour360Url: 'https://tour.test/1' };
    render(gallery(listing({ ...tour, hasGeneratedVideo: true, generatedVideoUrl: 'https://media.test/v.mp4', generatedVideoDuration: 4 })));
    act(() => { vi.advanceTimersByTime(3999); });
    expect(document.querySelector('video')).not.toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(document.querySelector('video')).toBeNull();
    expect(screen.getByText('property:gallery.enter3DTour')).toBeTruthy();
  });

  it('an embed gives way after 10 s; the 3D tour badge waits for the video to end', () => {
    render(gallery(listing({ tourUrl: 'https://youtu.be/dQw4w9WgXcQ', virtualTour360Url: 'https://tour.test/1' })));
    act(() => { vi.advanceTimersByTime(9999); });
    expect(document.querySelector('iframe')).not.toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.getByText('property:gallery.enter3DTour')).toBeTruthy();
  });

  it('skip, the end of the video and mute', () => {
    const generated = listing({ hasGeneratedVideo: true, generatedVideoUrl: 'https://media.test/v.mp4' });
    const { unmount } = render(gallery(generated));
    const mute = screen.getByTitle('property:gallery.unmute');
    fireEvent.click(mute);
    expect(screen.getByTitle('property:gallery.mute')).toBeTruthy();
    expect((document.querySelector('video') as HTMLVideoElement).muted).toBe(false);
    fireEvent.click(screen.getByText('property:gallery.skipVideo'));
    expect(document.querySelector('video')).toBeNull();
    unmount();
    render(gallery(generated));
    fireEvent.ended(document.querySelector('video')!);
    expect(document.querySelector('video')).toBeNull();
  });

  it('street view, its full-screen toggle, and back to the photos', () => {
    const { container } = render(gallery(listing()));
    pick('actions.streetView');
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe('https://www.google.com/maps?layer=c&cbll=41.3,19.45&cbp=12,0,0,0,0&output=svembed');
    fireEvent.click(screen.getByTitle('property:gallery.fullscreen'));
    expect(container.querySelector('iframe')?.parentElement?.className).toBe('relative w-full h-full fixed inset-0 z-50 bg-black');
    fireEvent.click(screen.getByTitle('property:gallery.exitFullscreen'));
    fireEvent.click(screen.getByText('property:gallery.backToPhotos'));
    expect(container.querySelector('iframe')).toBeNull();
    expect(counter()).toBe('1 / 4');
  });

  it('arrows, thumbnails and the more button move through the photos, wrapping round', () => {
    const { container } = render(gallery(listing()));
    fireEvent.click(screen.getByLabelText('property:gallery.prevImage'));
    expect(counter()).toBe('4 / 4');
    fireEvent.click(screen.getByLabelText('property:gallery.nextImage'));
    expect(counter()).toBe('1 / 4');
    const thumbs = container.querySelectorAll('.overflow-x-auto.-mx-4 > button');
    fireEvent.click(thumbs[2]);
    expect(counter()).toBe('3 / 4');
    expect(thumbs[2].className).toContain('border-primary shadow-lg');
  });

  it('a category shows its photos from the first; All shows them all again', () => {
    render(gallery(listing()));
    fireEvent.click(screen.getByLabelText('property:gallery.nextImage'));
    fireEvent.click(screen.getByText(/property:photos\.categories\.kitchen/));
    expect(counter()).toBe('1 / 2');
    fireEvent.click(screen.getByText(/property:photos\.all/));
    expect(counter()).toBe('1 / 4');
  });

  it('turns every 5 s while the tab is visible', () => {
    render(gallery(listing()));
    act(() => { vi.advanceTimersByTime(5000); });
    expect(counter()).toBe('2 / 4');
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); vi.advanceTimersByTime(15000); });
    expect(counter()).toBe('2 / 4');
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); vi.advanceTimersByTime(5000); });
    expect(counter()).toBe('3 / 4');
  });

  it('controlled: reports index and category changes instead of keeping them', () => {
    const onImageIndexChange = vi.fn();
    const onCategoryChange = vi.fn();
    render(gallery(listing(), { activeCategory: 'kitchen', currentImageIndex: 1, onImageIndexChange, onCategoryChange }));
    expect(counter()).toBe('2 / 2');
    fireEvent.click(screen.getByLabelText('property:gallery.nextImage'));
    fireEvent.click(screen.getByText(/property:photos\.categories\.bedroom/));
    expect(onImageIndexChange.mock.calls).toEqual([[0], [0]]);
    expect(onCategoryChange).toHaveBeenCalledWith('bedroom');
    expect(counter()).toBe('2 / 2');
  });

  it('the in-gallery ad appears from the second photo, and stays closed once closed', () => {
    render(gallery(listing()));
    expect(screen.queryByTestId('gallery-ad')).toBeNull();
    fireEvent.click(screen.getByLabelText('property:gallery.nextImage'));
    fireEvent.click(screen.getByTestId('gallery-ad'));
    fireEvent.click(screen.getByLabelText('property:gallery.nextImage'));
    expect(screen.queryByTestId('gallery-ad')).toBeNull();
  });

  it('the photo opens the viewer; the overlay buttons do their own thing only', () => {
    const onOpenViewer = vi.fn(); const onOpenFloorPlan = vi.fn(); const onFavoriteClick = vi.fn(); const onView3DMap = vi.fn();
    render(gallery(listing(), { onOpenViewer, onOpenFloorPlan, onFavoriteClick, onView3DMap }));
    fireEvent.click(screen.getByLabelText('property:gallery.viewImages'));
    fireEvent.click(screen.getByLabelText('property:gallery.seeOnFloorPlan'));
    fireEvent.click(screen.getByLabelText('property:actions.addFavorite'));
    fireEvent.click(screen.getByLabelText('property:gallery.view3DMap'));
    expect(onOpenViewer).toHaveBeenCalledTimes(1);
    expect(onOpenFloorPlan).toHaveBeenCalledWith(photo(1));
    expect(onFavoriteClick).toHaveBeenCalledTimes(1);
    expect(onView3DMap).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByLabelText('property:gallery.nextImage'));
    expect(screen.queryByLabelText('property:gallery.seeOnFloorPlan')).toBeNull();
  });

  it('a photo that fails shows the building placeholder', () => {
    const { container } = render(gallery(listing()));
    fireEvent.error(container.querySelector(`img[data-gallery-url="${photo(1)}"]`)!);
    expect(container.querySelector('img[data-gallery-url]')).toBeNull();
    expect(container.querySelector('.from-neutral-700.to-neutral-800 svg')).not.toBeNull();
  });

  it("an Instagram embed takes the height it reports", () => {
    const { container } = render(gallery(listing({ tourUrl: 'https://www.instagram.com/reel/C0deX/' })));
    const frame = container.querySelector('iframe') as HTMLIFrameElement;
    act(() => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.instagram.com', source: frame.contentWindow, data: JSON.stringify({ type: 'MEASURE', details: { height: 640 } }) }));
    });
    const box = container.querySelector('.bg-neutral-900.overflow-hidden') as HTMLElement;
    expect(box.getAttribute('style')).toBe('max-height: 90vh; height: 640px;');
    expect(box.className).toBe('relative w-full bg-neutral-900 overflow-hidden ');
  });
});
