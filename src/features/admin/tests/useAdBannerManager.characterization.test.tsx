/**
 * Characterization of useAdBannerManager before its load became a query:
 * the first load, the form for a new and an edited banner, the image upload,
 * save (checks, https:// added, the body), delete (asks first), on/off, and
 * the error line.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AdBannerAdmin } from '@/src/features/promo';

const m = vi.hoisted(() => ({
  getAdBanners: vi.fn(), uploadAdBannerImage: vi.fn(), saveAdBanner: vi.fn(), deleteAdBanner: vi.fn(), setAdBannerActive: vi.fn(),
}));
vi.mock('@/src/features/admin/data/adBannerAdminApi', () => m);

import { useAdBannerManager, normalizeUrl } from '@/src/features/admin/presentation/hooks/useAdBannerManager';

const banner = {
  id: 'a1', title: 'Spring', advertiserName: 'Acme', advertiserContact: '', imageUrl: 'https://img.example.test/a.jpg',
  imagePublicId: '', linkUrl: 'https://acme.example.test', placement: 'header', page: 'home', category: '', price: 120,
  currency: '', isActive: true, isSticky: false, startDate: '2026-03-01T00:00:00.000Z', endDate: undefined, order: 2,
} as unknown as AdBannerAdmin;
const submit = { preventDefault: vi.fn() } as unknown as React.FormEvent;

// In case the hook reads a query cache: each test its own, without retries.
const setup = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const r = renderHook(() => useAdBannerManager(), { wrapper });
  await waitFor(() => expect(r.result.current.isLoading).toBe(false));
  return r;
};

describe('useAdBannerManager (characterization)', () => {
  beforeEach(() => {
    Object.values(m).forEach(f => f.mockReset());
    m.getAdBanners.mockResolvedValue({ banners: [banner] });
    m.uploadAdBannerImage.mockResolvedValue({ url: 'https://img.example.test/new.jpg', publicId: 'p1' });
    m.saveAdBanner.mockResolvedValue({});
    m.deleteAdBanner.mockResolvedValue({});
    m.setAdBannerActive.mockResolvedValue({});
  });
  afterEach(() => vi.restoreAllMocks());

  it('loads the banners once', async () => {
    const { result } = await setup();
    expect([result.current.banners, result.current.error, m.getAdBanners.mock.calls.length]).toEqual([[banner], null, 1]);
  });

  it('a failed load shows its message (nothing when it has none)', async () => {
    m.getAdBanners.mockRejectedValueOnce(new Error('Forbidden'));
    const { result } = await setup();
    await waitFor(() => expect(result.current.error).toBe('Forbidden'));
    expect(result.current.banners).toEqual([]);
  });

  it('add opens an empty form placed after the banners; edit fills it', async () => {
    const { result } = await setup();
    act(() => result.current.openAddModal());
    expect(result.current.showModal).toBe(true);
    expect(result.current.editingItem).toBeNull();
    expect(result.current.formData).toMatchObject({ title: '', placement: 'sticky-bottom', page: 'all', currency: 'EUR', isActive: true, isSticky: true, order: 1 });
    act(() => result.current.openEditModal(banner));
    expect(result.current.editingItem).toBe(banner);
    expect(result.current.formData).toEqual({
      title: 'Spring', advertiserName: 'Acme', advertiserContact: '', imageUrl: 'https://img.example.test/a.jpg', imagePublicId: '',
      linkUrl: 'https://acme.example.test', placement: 'header', page: 'home', category: '', price: '120', currency: 'EUR',
      isActive: true, isSticky: false, startDate: '2026-03-01', endDate: '', order: 2,
    });
  });

  it('save checks the required fields, adds https://, sends the body and reloads', async () => {
    const { result } = await setup();
    act(() => result.current.openAddModal());
    await act(() => result.current.handleSubmit(submit));
    expect(result.current.error).toBe('Title, advertiser, image and link are required');
    expect(m.saveAdBanner).not.toHaveBeenCalled();
    act(() => result.current.setFormData(f => ({ ...f, title: 'New', advertiserName: 'Bo', imageUrl: 'https://img.example.test/b.jpg', linkUrl: 'bo.example.test', price: '0' })));
    await act(() => result.current.handleSubmit(submit));
    expect(m.saveAdBanner).toHaveBeenCalledWith(undefined, {
      title: 'New', advertiserName: 'Bo', advertiserContact: undefined, imageUrl: 'https://img.example.test/b.jpg', imagePublicId: undefined,
      linkUrl: 'https://bo.example.test', placement: 'sticky-bottom', page: 'all', category: undefined, price: 0, currency: 'EUR',
      isActive: true, isSticky: true, startDate: undefined, endDate: undefined, order: 1,
    });
    await waitFor(() => expect(m.getAdBanners).toHaveBeenCalledTimes(2));
    expect([result.current.showModal, result.current.error, result.current.formData.title]).toEqual([false, null, '']);
  });

  it('an edited banner saves under its id; a failed save says why', async () => {
    m.saveAdBanner.mockRejectedValueOnce(new Error('Too long'));
    const { result } = await setup();
    act(() => result.current.openEditModal(banner));
    await act(() => result.current.handleSubmit(submit));
    expect(m.saveAdBanner.mock.calls[0][0]).toBe('a1');
    expect([result.current.error, result.current.showModal, result.current.isSaving]).toEqual(['Too long', true, false]);
  });

  it('upload puts the image on the form; a failure says why', async () => {
    m.uploadAdBannerImage.mockResolvedValueOnce({ url: 'https://img.example.test/new.jpg', publicId: 'p1' }).mockRejectedValueOnce(new Error('Too big'));
    const { result } = await setup();
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    const change = { target: { files: [file] } } as unknown as React.ChangeEvent<HTMLInputElement>;
    await act(() => result.current.handleFileUpload(change));
    expect((m.uploadAdBannerImage.mock.calls[0][0] as FormData).get('image')).toBe(file);
    expect([result.current.formData.imageUrl, result.current.formData.imagePublicId, result.current.isUploading]).toEqual(['https://img.example.test/new.jpg', 'p1', false]);
    await act(() => result.current.handleFileUpload(change));
    expect(result.current.error).toBe('Too big');
    await act(() => result.current.handleFileUpload({ target: { files: [] } } as unknown as React.ChangeEvent<HTMLInputElement>));
    expect(m.uploadAdBannerImage).toHaveBeenCalledTimes(2);
  });

  it('delete asks first; on/off flips the banner; both reload, or say why they failed', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    const { result } = await setup();
    await act(() => result.current.handleDelete('a1'));
    expect(m.deleteAdBanner).not.toHaveBeenCalled();
    expect(ask).toHaveBeenCalledWith('Delete this ad banner? This cannot be undone.');
    await act(() => result.current.handleDelete('a1'));
    expect(m.deleteAdBanner).toHaveBeenCalledWith('a1');
    await waitFor(() => expect(m.getAdBanners).toHaveBeenCalledTimes(2));
    await act(() => result.current.handleToggleActive(banner));
    expect(m.setAdBannerActive).toHaveBeenCalledWith('a1', false);
    await waitFor(() => expect(m.getAdBanners).toHaveBeenCalledTimes(3));
    m.setAdBannerActive.mockRejectedValueOnce(new Error('Nope'));
    await act(() => result.current.handleToggleActive(banner));
    expect(result.current.error).toBe('Nope');
  });

  it('adds https:// to a bare link only', () => {
    expect(['', 'a.example.test', '//a.example.test', 'http://a.example.test', ' HTTPS://a.example.test '].map(normalizeUrl))
      .toEqual(['', 'https://a.example.test', 'https://a.example.test', 'http://a.example.test', 'HTTPS://a.example.test']);
  });
});
