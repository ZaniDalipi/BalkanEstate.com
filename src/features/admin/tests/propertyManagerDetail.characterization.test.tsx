/**
 * Characterization of the admin's property windows before their split: the
 * view window for a full listing, an unfinished building and a bare one, and
 * the edit window (snapshots), plus what each edit field writes.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PropertyEditModal, PropertyViewModal } from '@/src/features/admin/presentation/components/PropertyManagerDetail';
import type { Property, PropertyEditForm } from '@/src/features/admin/presentation/hooks/usePropertyManager';

vi.mock('@/src/features/admin/presentation/components/AdminPropertyLocationEditor', () => ({
  default: ({ onChange, city }: { onChange: (p: Partial<PropertyEditForm>) => void; city: string }) => (
    <button type="button" data-testid="pin" onClick={() => onChange({ lat: 42.1, lng: 19.1 })}>{`pin ${city}`}</button>
  ),
}));
vi.mock('@/src/shared/components/avatar/UserAvatar', () => ({
  default: ({ alt, seed }: { alt: string; seed?: string }) => <span data-testid="avatar">{`${alt}|${seed}`}</span>,
}));

const full = {
  _id: 'p1', title: 'Sea villa', price: 250000, priceType: 'sale', status: 'active', address: 'Obala 1', city: 'Budva',
  country: 'Montenegro', propertyType: 'villa', bedrooms: 3, bathrooms: 2, area: 180, yearBuilt: 2015, parking: 2,
  description: 'Near the sea', isPromoted: true, views: 42, imageUrl: 'https://cdn.example.test/p1/a.jpg',
  images: [{ url: 'https://cdn.example.test/p1/a.jpg' }, { url: 'https://cdn.example.test/p1/b.jpg' }],
  sellerId: { _id: 'u1', name: 'Ana', email: 'ana@example.test', role: 'agent' },
  createdAt: '2026-01-02T10:00:00Z', updatedAt: '2026-02-03T10:00:00Z',
} as unknown as Property;

const viewProps = (property: Property) => ({
  property, onClose: vi.fn(), formatPrice: (p: number) => `€${p}`, formatDate: (d: string) => d.slice(0, 10),
  getStatusBadgeColor: (s: string) => `badge-${s}`, getPropertyTypeLabel: (t: string) => `type-${t}`,
});

const form: PropertyEditForm = {
  title: 'Sea villa', price: 250000, status: 'active', address: 'Obala 1', city: 'Budva', country: 'Montenegro',
  beds: 3, baths: 2, livingRooms: 1, sqft: 180, yearBuilt: 2015, parking: 2, propertyType: 'villa',
  description: 'Near the sea', isPromoted: false, lat: 42.28, lng: 18.84,
};

describe('PropertyViewModal (characterization)', () => {
  it('a full listing', () => {
    const { container } = render(<PropertyViewModal {...viewProps(full)} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an unfinished building, not promoted, no images or description', () => {
    const p = { ...full, constructionStatus: 'under-construction', expectedCompletionYear: 2028, isPromoted: false,
      imageUrl: undefined, images: [], description: undefined, views: undefined } as unknown as Property;
    const { container } = render(<PropertyViewModal {...viewProps(p)} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a bare listing with no seller and close', () => {
    const p = { ...full, bedrooms: undefined, bathrooms: undefined, area: undefined, yearBuilt: undefined, parking: undefined,
      sellerId: undefined } as unknown as Property;
    const props = viewProps(p);
    const { container } = render(<PropertyViewModal {...props} />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(container.querySelector('button')!);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});

describe('PropertyEditModal (characterization)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  const editProps = (over: Record<string, unknown> = {}) => ({
    property: full, editForm: form, setEditForm: vi.fn(), onClose: vi.fn(), onSubmit: vi.fn((e: React.FormEvent) => e.preventDefault()), ...over,
  });

  it('the edit window', () => {
    const { container } = render(<PropertyEditModal {...editProps()} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('each field writes its value; the pin patches the latest form', () => {
    const p = editProps();
    render(<PropertyEditModal {...p} />);
    const last = () => p.setEditForm.mock.calls.at(-1)![0];
    const change = (from: string, value: string) => fireEvent.change(screen.getByDisplayValue(from), { target: { value } });
    change('Sea villa', 'Hill villa');
    expect(last()).toEqual({ ...form, title: 'Hill villa' });
    change('Obala 1', 'Obala 2');
    expect(last()).toEqual({ ...form, address: 'Obala 2' });
    change('Budva', 'Kotor');
    expect(last()).toEqual({ ...form, city: 'Kotor' });
    change('Montenegro', 'Albania');
    expect(last()).toEqual({ ...form, country: 'Albania' });
    change('3', '4');
    expect(last()).toEqual({ ...form, beds: 4 });
    change('2', '3');
    expect(last()).toEqual({ ...form, baths: 3 });
    change('180', '200');
    expect(last()).toEqual({ ...form, sqft: 200 });
    change('2015', '2016');
    expect(last()).toEqual({ ...form, yearBuilt: 2016 });
    change('Near the sea', 'By the hills');
    expect(last()).toEqual({ ...form, description: 'By the hills' });
    fireEvent.change(screen.getByDisplayValue('admin:properties.status.active'), { target: { value: 'sold' } });
    expect(last()).toEqual({ ...form, status: 'sold' });
    fireEvent.click(screen.getByRole('checkbox'));
    expect(last()).toEqual({ ...form, isPromoted: true });
    const typeSelect = screen.getAllByRole('combobox')[1];
    fireEvent.change(typeSelect, { target: { value: 'apartment' } });
    expect(last()).toEqual({ ...form, propertyType: 'apartment' });
    fireEvent.click(screen.getByTestId('pin'));
    const updater = last() as (prev: PropertyEditForm) => PropertyEditForm;
    expect(updater({ ...form, title: 'Newer' })).toEqual({ ...form, title: 'Newer', lat: 42.1, lng: 19.1 });
  });

  it('cancel, close and save call their handlers', () => {
    const p = editProps();
    const { container } = render(<PropertyEditModal {...p} />);
    fireEvent.click(screen.getByText('admin:confirmations.cancel'));
    fireEvent.click(container.querySelector('button')!);
    expect(p.onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByText('admin:properties.saveChanges'));
    expect(p.onSubmit).toHaveBeenCalledTimes(1);
  });
});
