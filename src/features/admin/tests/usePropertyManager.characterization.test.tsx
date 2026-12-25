/**
 * Characterization of usePropertyManager before its split: the page request
 * and its filters, the view and edit windows, what save, promote and delete
 * send and how the list and messages change, and the formatters and image
 * helpers.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Property } from '@/src/features/admin/domain/adminProperty';

const m = vi.hoisted(() => ({
  getAdminPropertyPage: vi.fn(), updateAdminProperty: vi.fn(), deleteAdminProperty: vi.fn(), confirm: vi.fn(),
}));
vi.mock('@/src/features/admin/data/propertyAdminApi', () => ({
  getAdminPropertyPage: m.getAdminPropertyPage, updateAdminProperty: m.updateAdminProperty, deleteAdminProperty: m.deleteAdminProperty,
}));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: m.confirm }) }));

import { usePropertyManager } from '@/src/features/admin/presentation/hooks/usePropertyManager';
import { getPropertyImage, getAllPropertyImages } from '@/src/features/admin/domain/adminPropertyList';

const villa = {
  _id: 'p1', title: 'Sea villa', price: 500000, status: 'active', address: 'Coast 1', city: 'Budva', country: 'Montenegro',
  beds: 4, baths: 3, livingRooms: 2, sqft: 240, yearBuilt: 2015, parking: 2, propertyType: 'villa', description: 'Nice',
  isPromoted: false, lat: 42.29, lng: 18.84, imageUrl: 'https://cdn.example.test/a.jpg',
  images: [{ url: 'https://cdn.example.test/a.jpg' }, { url: 'https://cdn.example.test/b.jpg' }, {}],
} as unknown as Property;
const flat = {
  _id: 'p2', status: 'pending', bedrooms: 2, bathrooms: 1, area: 70, isPromoted: true, promotionTier: 'premium',
  images: [{ url: 'https://cdn.example.test/c.jpg' }],
} as unknown as Property;
const plot = { _id: 'p3', status: 'sold' } as unknown as Property;
const submit = { preventDefault: vi.fn() } as unknown as React.FormEvent;

const setup = async () => {
  // The page is a query: each test gets its own cache, without retries.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const r = renderHook(() => usePropertyManager(), { wrapper });
  await waitFor(() => expect(r.result.current.isLoading).toBe(false));
  return r;
};
const lastParams = () => (m.getAdminPropertyPage.mock.calls.at(-1)![0] as URLSearchParams).toString();

describe('usePropertyManager (characterization)', () => {
  beforeEach(() => {
    Object.values(m).forEach(f => f.mockReset());
    m.getAdminPropertyPage.mockResolvedValue({ properties: [villa, flat, plot], pagination: { totalPages: 3, totalItems: 40 } });
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('loads a page of 15 and reloads when the page or a filter changes', async () => {
    const { result } = await setup();
    expect(lastParams()).toBe('page=1&limit=15');
    expect([result.current.properties.length, result.current.totalPages, result.current.totalProperties]).toEqual([3, 3, 40]);
    expect(result.current.stats).toEqual({ total: 40, active: 1, pending: 1, promoted: 1 });
    act(() => {
      result.current.setFilterStatus('pending'); result.current.setFilterType('villa');
      result.current.setFilterPromoted('true'); result.current.setSearchQuery('sea'); result.current.setCurrentPage(2);
    });
    await waitFor(() => expect(lastParams()).toBe('page=2&limit=15&status=pending&propertyType=villa&isPromoted=true&search=sea'));
  });

  it('an empty answer and a failed load', async () => {
    m.getAdminPropertyPage.mockResolvedValueOnce({});
    const { result } = await setup();
    expect([result.current.properties, result.current.totalPages, result.current.totalProperties]).toEqual([[], 1, 0]);
    m.getAdminPropertyPage.mockRejectedValueOnce(new Error('x'));
    act(() => result.current.setCurrentPage(2));
    await waitFor(() => expect(result.current.error).toBe('Failed to load properties'));
  });

  it('view and edit open their windows; edit fills the form with fallbacks', async () => {
    const { result } = await setup();
    act(() => result.current.handleViewProperty(flat));
    expect([result.current.isViewModalOpen, result.current.viewingProperty]).toEqual([true, flat]);
    act(() => result.current.handleEditProperty(flat));
    expect(result.current.editForm).toEqual({
      title: '', price: 0, status: 'pending', address: '', city: '', country: '', beds: 2, baths: 1, livingRooms: 0, sqft: 70,
      yearBuilt: new Date().getFullYear(), parking: 0, propertyType: 'house', description: '', isPromoted: true, lat: 0, lng: 0,
    });
    act(() => result.current.handleEditProperty(villa));
    expect(result.current.editForm).toMatchObject({ title: 'Sea villa', beds: 4, sqft: 240, yearBuilt: 2015, propertyType: 'villa', lat: 42.29 });
    expect([result.current.isEditModalOpen, result.current.editingProperty]).toEqual([true, villa]);
  });

  it('saving sends the form without the price, and the pin only when it is valid', async () => {
    m.updateAdminProperty.mockResolvedValue({});
    const { result } = await setup();
    await act(() => result.current.handleUpdateProperty(submit));
    expect(m.updateAdminProperty).not.toHaveBeenCalled();
    act(() => result.current.handleEditProperty(villa));
    act(() => result.current.setEditForm(f => ({ ...f, title: 'Sea villa 2', price: 1 })));
    await act(() => result.current.handleUpdateProperty(submit));
    const body = m.updateAdminProperty.mock.calls[0][1];
    expect(m.updateAdminProperty.mock.calls[0][0]).toBe('p1');
    expect(body).not.toHaveProperty('price');
    expect(body).toMatchObject({ title: 'Sea villa 2', lat: 42.29, lng: 18.84 });
    expect(result.current.properties[0]).toMatchObject({ title: 'Sea villa 2', price: 500000 });
    expect([result.current.isEditModalOpen, result.current.editingProperty, result.current.successMessage])
      .toEqual([false, null, 'Property updated successfully']);
    act(() => result.current.handleEditProperty(flat));
    await act(() => result.current.handleUpdateProperty(submit));
    expect(m.updateAdminProperty.mock.calls[1][1]).not.toHaveProperty('lat');
  });

  it('a bad pin or a failed save shows an error for 5 seconds; success clears after 3', async () => {
    const { result } = await setup();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    act(() => result.current.handleEditProperty(villa));
    act(() => result.current.setEditForm(f => ({ ...f, lat: 95 })));
    await act(() => result.current.handleUpdateProperty(submit));
    expect(result.current.error).toBe('Enter a valid map location (latitude -90..90, longitude -180..180)');
    expect(m.updateAdminProperty).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current.error).toBeNull();
    act(() => result.current.setEditForm(f => ({ ...f, lat: 42 })));
    m.updateAdminProperty.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce({});
    await act(() => result.current.handleUpdateProperty(submit));
    expect(result.current.error).toBe('Failed to update property');
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current.error).toBeNull();
    await act(() => result.current.handleUpdateProperty(submit));
    act(() => { vi.advanceTimersByTime(2999); });
    expect(result.current.successMessage).toBe('Property updated successfully');
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.successMessage).toBeNull();
  });

  it('promoting for a week and unpromoting update the row', async () => {
    m.updateAdminProperty.mockResolvedValue({});
    const { result } = await setup();
    await act(() => result.current.handleTogglePromoted(villa));
    expect(m.updateAdminProperty).toHaveBeenLastCalledWith('p1', { isPromoted: true });
    const promoted = result.current.properties[0] as Property & { promotionStartDate?: Date; promotionEndDate?: Date };
    expect(promoted).toMatchObject({ isPromoted: true, promotionTier: 'standard' });
    const start = promoted.promotionStartDate as Date, end = promoted.promotionEndDate as Date;
    expect(end.getTime() - start.getTime()).toBe(7 * 24 * 60 * 60 * 1000);
    expect(result.current.successMessage).toBe('Property promoted for 1 week successfully');
    await act(() => result.current.handleTogglePromoted(flat));
    expect(result.current.properties[1]).toMatchObject({ isPromoted: false, promotionTier: undefined, promotionStartDate: undefined, promotionEndDate: undefined });
    expect(result.current.successMessage).toBe('Property unpromoted successfully');
    m.updateAdminProperty.mockRejectedValueOnce(new Error('x'));
    await act(() => result.current.handleTogglePromoted(villa));
    expect(result.current.error).toBe('Failed to update property');
  });

  it('delete asks first, then removes the row and lowers the total', async () => {
    m.confirm.mockResolvedValueOnce(false).mockResolvedValue(true);
    m.deleteAdminProperty.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    await act(() => result.current.handleDeleteProperty('p2', 'Flat'));
    expect(m.deleteAdminProperty).not.toHaveBeenCalled();
    expect(m.confirm).toHaveBeenCalledWith({
      title: 'admin:properties.deleteTitle', message: 'admin:properties.deleteConfirm', confirmLabel: 'admin:common.delete',
      cancelLabel: 'admin:common.cancel', type: 'danger',
    });
    await act(() => result.current.handleDeleteProperty('p2', 'Flat'));
    expect(m.deleteAdminProperty).toHaveBeenCalledWith('p2');
    expect([result.current.properties.map(p => p._id), result.current.totalProperties, result.current.successMessage])
      .toEqual([['p1', 'p3'], 39, 'Property deleted successfully']);
    await act(() => result.current.handleDeleteProperty('p1', 'Villa'));
    expect(result.current.error).toBe('Failed to delete property');
  });

  it('formats prices, dates, statuses and types', async () => {
    const { result } = await setup();
    const c = result.current;
    expect(c.formatPrice(1234567)).toBe('€1,234,567');
    expect(c.formatDate('2026-03-04T05:06:00')).toBe(new Date('2026-03-04T05:06:00').toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    }));
    expect(['active', 'pending', 'sold', 'x'].map(c.getStatusBadgeColor)).toEqual([
      'bg-green-100 text-green-800', 'bg-yellow-100 text-yellow-800', 'bg-gray-100 text-gray-800', 'bg-gray-100 text-gray-800',
    ]);
    expect(['house', 'apartment', 'villa', 'land', 'commercial', 'other', 'barn'].map(c.getPropertyTypeLabel))
      .toEqual(['House', 'Apartment', 'Villa', 'Land', 'Commercial', 'Other', 'barn']);
  });

  it('picks the listing photo and lists every photo once', () => {
    expect([getPropertyImage(villa), getPropertyImage(flat), getPropertyImage(plot)])
      .toEqual(['https://cdn.example.test/a.jpg', 'https://cdn.example.test/c.jpg', null]);
    expect(getAllPropertyImages(villa)).toEqual(['https://cdn.example.test/a.jpg', 'https://cdn.example.test/b.jpg']);
    expect(getAllPropertyImages(plot)).toEqual([]);
  });
});
