/**
 * Characterization of the admin's property list before its split: loading, a
 * page of listings with messages and pagination, and an empty list
 * (snapshots), plus what the filters, row buttons, pages and windows call.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/features/admin/presentation/hooks/usePropertyManager';

const h = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('@/src/features/admin/presentation/hooks/usePropertyManager', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/admin/presentation/hooks/usePropertyManager')>()),
  usePropertyManager: () => h.state,
}));
vi.mock('@/src/features/admin/presentation/components/PropertyManagerDetail', () => ({
  PropertyViewModal: ({ property, onClose }: { property: Property; onClose: () => void }) => (
    <button type="button" data-testid="view-modal" onClick={onClose}>{`view ${property._id}`}</button>
  ),
  PropertyEditModal: ({ property, onClose, onSubmit }: { property: Property; onClose: () => void; onSubmit: () => void }) => (
    <div data-testid="edit-modal">
      <button type="button" onClick={onClose}>{`close edit ${property._id}`}</button>
      <button type="button" onClick={onSubmit}>save edit</button>
    </div>
  ),
}));

import PropertyManager from '@/src/features/admin/presentation/components/PropertyManager';

const villa = {
  _id: 'p1', title: 'Sea villa', price: 250000, priceType: 'sale', status: 'active', address: 'Obala 1', city: 'Budva',
  country: 'Montenegro', propertyType: 'villa', bedrooms: 3, bathrooms: 2, area: 180, isPromoted: true, views: 42,
  imageUrl: 'https://cdn.example.test/p1/a.jpg', sellerId: { _id: 'u1', name: 'Ana', email: 'ana@example.test', role: 'agent' },
  createdAt: '2026-01-02', updatedAt: '2026-02-03',
} as unknown as Property;
const flat = {
  ...villa, _id: 'p2', title: 'City flat', status: 'pending', propertyType: 'apartment', isPromoted: false, views: undefined,
  imageUrl: undefined, images: [], bedrooms: undefined, beds: 1, bathrooms: undefined, baths: undefined, area: undefined, sqft: 40,
  priceType: '', sellerId: undefined,
} as unknown as Property;

const base = () => ({
  properties: [villa, flat], isLoading: false, error: null, successMessage: null,
  stats: { active: 10, pending: 2, promoted: 3 }, totalProperties: 45, totalPages: 3, currentPage: 2,
  setCurrentPage: vi.fn(), searchQuery: 'sea', setSearchQuery: vi.fn(), filterStatus: 'all', setFilterStatus: vi.fn(),
  filterType: 'all', setFilterType: vi.fn(), filterPromoted: 'all', setFilterPromoted: vi.fn(),
  isViewModalOpen: false, setIsViewModalOpen: vi.fn(), viewingProperty: null, isEditModalOpen: false,
  setIsEditModalOpen: vi.fn(), editingProperty: null, editForm: {}, setEditForm: vi.fn(), fetchProperties: vi.fn(),
  handleViewProperty: vi.fn(), handleEditProperty: vi.fn(), handleUpdateProperty: vi.fn(), handleTogglePromoted: vi.fn(),
  handleDeleteProperty: vi.fn(), formatPrice: (p: number) => `€${p}`, formatDate: (d: string) => d,
  getStatusBadgeColor: (s: string) => `badge-${s}`, getPropertyTypeLabel: (t: string) => `type-${t}`,
});
type State = ReturnType<typeof base>;
const s = () => h.state as unknown as State;

describe('PropertyManager (characterization)', () => {
  beforeEach(() => { h.state = base(); });

  it('loading before the first page', () => {
    h.state = { ...base(), isLoading: true, properties: [] };
    const { container } = render(<PropertyManager />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a page of listings with both messages and pagination', () => {
    h.state = { ...base(), successMessage: 'Saved', error: 'Failed once' };
    const { container } = render(<PropertyManager />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an empty list on one page', () => {
    h.state = { ...base(), properties: [], totalPages: 1, currentPage: 1 };
    const { container } = render(<PropertyManager />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('the filters and refresh call their setters', () => {
    render(<PropertyManager />);
    fireEvent.change(screen.getByDisplayValue('sea'), { target: { value: 'hill' } });
    expect(s().setSearchQuery).toHaveBeenCalledWith('hill');
    const [status, type, promoted] = screen.getAllByRole('combobox');
    fireEvent.change(status, { target: { value: 'sold' } });
    fireEvent.change(type, { target: { value: 'villa' } });
    fireEvent.change(promoted, { target: { value: 'true' } });
    expect(s().setFilterStatus).toHaveBeenCalledWith('sold');
    expect(s().setFilterType).toHaveBeenCalledWith('villa');
    expect(s().setFilterPromoted).toHaveBeenCalledWith('true');
    fireEvent.click(screen.getByText('admin:ui.propertyManager.refresh'));
    expect(s().fetchProperties).toHaveBeenCalledTimes(1);
  });

  it('the row buttons act on their listing', () => {
    render(<PropertyManager />);
    fireEvent.click(screen.getAllByTitle('admin:ui.propertyManager.viewDetails')[1]);
    expect(s().handleViewProperty).toHaveBeenCalledWith(flat);
    fireEvent.click(screen.getByTitle('admin:ui.propertyManager.removePromotion'));
    expect(s().handleTogglePromoted).toHaveBeenCalledWith(villa);
    fireEvent.click(screen.getByTitle('admin:ui.propertyManager.promoteProperty'));
    expect(s().handleTogglePromoted).toHaveBeenLastCalledWith(flat);
    fireEvent.click(screen.getAllByTitle('admin:ui.propertyManager.editProperty')[0]);
    expect(s().handleEditProperty).toHaveBeenCalledWith(villa);
    fireEvent.click(screen.getAllByTitle('admin:ui.propertyManager.deleteProperty')[1]);
    expect(s().handleDeleteProperty).toHaveBeenCalledWith('p2', 'City flat');
  });

  it('previous and next step the page within bounds', () => {
    render(<PropertyManager />);
    fireEvent.click(screen.getByText('admin:ui.propertyManager.previous'));
    fireEvent.click(screen.getByText('admin:ui.propertyManager.next'));
    const [prev, next] = s().setCurrentPage.mock.calls.map(c => c[0] as (p: number) => number);
    expect([prev(2), prev(1), next(2), next(3)]).toEqual([1, 1, 3, 3]);
  });

  it('the view and edit windows open with their listing and close', () => {
    h.state = { ...base(), isViewModalOpen: true, viewingProperty: villa, isEditModalOpen: true, editingProperty: flat };
    render(<PropertyManager />);
    fireEvent.click(screen.getByText('view p1'));
    expect(s().setIsViewModalOpen).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByText('close edit p2'));
    expect(s().setIsEditModalOpen).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByText('save edit'));
    expect(s().handleUpdateProperty).toHaveBeenCalledTimes(1);
  });
});
