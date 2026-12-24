/**
 * Characterization of the ad-banner form before its split: the markup for a
 * new banner and for an edited one with an image (snapshots), the size note
 * once the image loads, and what each field writes into the form.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdBannerManagerForm from '@/src/features/admin/presentation/components/AdBannerManagerForm';
import type { AdBannerFormData } from '@/src/features/admin/presentation/hooks/useAdBannerManager';
import type { AdBannerAdmin } from '@/src/features/promo';

const empty: AdBannerFormData = {
  title: '', advertiserName: '', advertiserContact: '', imageUrl: '', imagePublicId: '', linkUrl: '',
  placement: 'sticky-bottom', page: 'all', category: '', price: '', currency: 'EUR',
  isActive: true, isSticky: false, startDate: '', endDate: '', order: 0,
};

const filled: AdBannerFormData = {
  ...empty, title: 'Summer', advertiserName: 'Bank X', advertiserContact: 'ads@bankx.test',
  imageUrl: 'https://cdn.example.test/ads/a1/original.jpg', linkUrl: 'bankx.test', placement: 'sidebar', page: 'search',
  category: 'premium', price: '120', startDate: '2026-06-01', endDate: '2026-06-30', order: 1, isSticky: true,
};

/** Applies each update to a running copy, so the last call shows what the field wrote. */
const capture = (start: AdBannerFormData) => {
  let current = start;
  const setFormData = vi.fn((u: React.SetStateAction<AdBannerFormData>) => {
    current = typeof u === 'function' ? u(current) : u;
  });
  return { setFormData, read: () => current };
};

const props = (formData: AdBannerFormData, over: Record<string, unknown> = {}) => ({
  editingItem: null as AdBannerAdmin | null, formData, setFormData: vi.fn(), isUploading: false, isSaving: false,
  error: null as string | null, fileInputRef: React.createRef<HTMLInputElement>(), onClose: vi.fn(), onSubmit: vi.fn(),
  onFileUpload: vi.fn(), ...over,
});

describe('AdBannerManagerForm (characterization)', () => {
  it('a new banner', () => {
    const { container } = render(<AdBannerManagerForm {...props(empty)} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an edited banner with an image, an error, while uploading and saving', () => {
    const { container } = render(<AdBannerManagerForm {...props(filled, {
      editingItem: { _id: 'a1' } as unknown as AdBannerAdmin, error: 'Bad link', isUploading: true, isSaving: true,
    })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('notes a small image and a large one once loaded', () => {
    const { container, rerender } = render(<AdBannerManagerForm {...props(filled)} />);
    const img = screen.getByAltText('preview');
    Object.defineProperty(img, 'naturalWidth', { value: 320, configurable: true });
    Object.defineProperty(img, 'naturalHeight', { value: 200, configurable: true });
    fireEvent.load(img);
    expect(screen.getByText('admin:adBanners.imageLowRes')).toBeTruthy();
    Object.defineProperty(img, 'naturalWidth', { value: 1200, configurable: true });
    Object.defineProperty(img, 'naturalHeight', { value: 2400, configurable: true });
    fireEvent.load(img);
    expect(screen.getByText('admin:adBanners.imageGood2')).toBeTruthy();
    expect(container.innerHTML).toMatchSnapshot();
    // A new image clears the note until it loads.
    rerender(<AdBannerManagerForm {...props({ ...filled, imageUrl: 'https://cdn.example.test/ads/a2/original.jpg' })} />);
    expect(screen.queryByText('admin:adBanners.imageGood2')).toBeNull();
  });

  it('each field writes its value', () => {
    const c = capture(filled);
    render(<AdBannerManagerForm {...props(filled, { setFormData: c.setFormData })} />);
    const change = (from: string, value: string) => fireEvent.change(screen.getByDisplayValue(from), { target: { value } });
    change('Summer', 'Winter');
    change('Bank X', 'Bank Y');
    change('bankx.test', 'banky.test');
    change('ads@bankx.test', '+382 1');
    change('premium', 'gold');
    change('120', '150');
    change('EUR', 'usd');
    change('2026-06-01', '2026-07-01');
    change('2026-06-30', '2026-07-31');
    change('1', '3');
    fireEvent.change(screen.getByDisplayValue('Sidebar'), { target: { value: 'footer' } });
    fireEvent.change(screen.getByDisplayValue('Search Results'), { target: { value: 'home' } });
    const [active, sticky] = screen.getAllByRole('checkbox');
    fireEvent.click(active);
    fireEvent.click(sticky);
    expect(c.read()).toEqual({
      ...filled, title: 'Winter', advertiserName: 'Bank Y', linkUrl: 'banky.test', advertiserContact: '+382 1',
      category: 'gold', price: '150', currency: 'USD', startDate: '2026-07-01', endDate: '2026-07-31', order: 3,
      placement: 'footer', page: 'home', isActive: false, isSticky: false,
    });
  });

  it('close, cancel, upload and submit call their handlers', () => {
    const p = props(empty);
    const { container } = render(<AdBannerManagerForm {...p} />);
    fireEvent.click(screen.getByText('admin:adBanners.cancel'));
    fireEvent.click(container.querySelector('button')!);
    expect(p.onClose).toHaveBeenCalledTimes(2);
    fireEvent.change(container.querySelector('#ad-banner-file')!, { target: { files: [] } });
    expect(p.onFileUpload).toHaveBeenCalledTimes(1);
    fireEvent.submit(container.querySelector('form')!);
    expect(p.onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link').getAttribute('href')).toContain('/en');
  });
});
