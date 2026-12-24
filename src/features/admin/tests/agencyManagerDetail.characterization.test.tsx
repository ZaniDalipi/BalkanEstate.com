/**
 * Characterization of the agency view and edit windows (AgencyManagerDetail)
 * before their split: the markup of both windows (snapshots) and what the
 * buttons and fields call. The test i18n setup renders translation keys.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AgencyManagerDetail from '@/src/features/admin/presentation/components/AgencyManagerDetail';
import type { Agency } from '@/src/shared/types/models';
import type { AgencyEditForm } from '@/src/features/admin/presentation/hooks/useAgencyManager';

vi.mock('@/src/features/admin/presentation/components/residences/AgencyAllowanceCard', () => ({
  AgencyAllowanceCard: ({ agencyId }: { agencyId: string }) => <div data-testid={`allowance-${agencyId}`} />,
}));
vi.mock('@/src/features/admin/presentation/components/agency-detail/AgencyListingLimitOverride', () => ({
  default: () => <div data-testid="limit-override" />,
}));
vi.mock('@/src/features/seller/MapLocationPicker.lazy', () => ({
  default: (p: { lat: number; lng: number; zoom: number }) => <div data-testid="map-picker" data-lat={p.lat} data-lng={p.lng} data-zoom={p.zoom} />,
}));

const agency = {
  _id: 'ag1', name: 'Adriatic Homes', slug: 'adriatic-homes', description: 'Coastal homes', logo: '',
  email: 'info@adriatic.test', phone: '+38269000000', website: 'https://adriatic.test',
  address: 'Main St 1', city: 'Budva', country: 'Montenegro',
  ownerId: { name: 'Owner Ana', email: 'ana@adriatic.test', role: 'agency_owner' },
  subscription: { status: 'active', autoRenew: true, startDate: '2026-01-01', expiresAt: '2027-01-01', amount: 999, currency: 'EUR' },
  specialties: ['Villas', 'Apartments'], certifications: ['Licensed'], isFeatured: true,
  businessHours: { monday: '9-17', tuesday: '', sunday: 'closed' },
  totalAgents: 1, agents: [{ _id: 'u2', name: 'Agent Bo', email: 'bo@adriatic.test', role: 'agent' }],
  createdAt: '2025-05-01', updatedAt: '2026-02-01',
} as unknown as Agency;

const form: AgencyEditForm = {
  name: 'Adriatic Homes', description: 'Coastal homes', website: 'https://adriatic.test', phone: '+38269000000',
  email: 'info@adriatic.test', address: 'Main St 1', city: 'Budva', country: 'Montenegro', zipCode: '85310',
  lat: 42.28, lng: 18.84, facebookUrl: 'https://facebook.com/a', instagramUrl: '', linkedinUrl: '', twitterUrl: '',
  yearsInBusiness: 12, specialties: ['Villas', 'Apartments'], certifications: ['Licensed'], isFeatured: true,
  featuredStartDate: '', featuredEndDate: '', adRotationOrder: 0,
  businessHours: { monday: '9-17', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
} as AgencyEditForm;

const props = (over: Partial<React.ComponentProps<typeof AgencyManagerDetail>> = {}) => ({
  isViewModalOpen: false, setIsViewModalOpen: vi.fn(), viewingAgency: agency,
  isEditModalOpen: false, setIsEditModalOpen: vi.fn(), editingAgency: agency,
  editForm: form, setEditForm: vi.fn(), handleUpdateAgency: vi.fn((e: React.FormEvent) => e.preventDefault()),
  handleActivateSubscription: vi.fn(), handleDeactivateSubscription: vi.fn(),
  subscriptionLoading: null, formatDate: (d: string) => `date(${d})`,
  ...over,
});

describe('AgencyManagerDetail (characterization)', () => {
  it('renders nothing when both windows are closed', () => {
    const { container } = render(<AgencyManagerDetail {...props()} />);
    expect(container.innerHTML).toBe('');
  });

  it('view window: every section', () => {
    const { container } = render(<AgencyManagerDetail {...props({ isViewModalOpen: true })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('view window: an agency with no subscription, owner, extras or agents', () => {
    const bare = { ...agency, ownerId: 'u1', subscription: undefined, specialties: [], certifications: [], isFeatured: false,
      businessHours: { monday: '' }, agents: [], totalAgents: 0, logo: 'https://cdn.test/logo.jpg', website: '' } as unknown as Agency;
    const { container } = render(<AgencyManagerDetail {...props({ isViewModalOpen: true, viewingAgency: bare })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('view window: the subscription buttons and close', () => {
    const p = props({ isViewModalOpen: true });
    render(<AgencyManagerDetail {...p} />);
    fireEvent.click(screen.getByText('admin:agencies.deactivateSubscription'));
    expect(p.handleDeactivateSubscription).toHaveBeenCalledWith('ag1', 'Adriatic Homes');
    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(p.setIsViewModalOpen).toHaveBeenCalledWith(false);
  });

  it('view window: activate when expired, disabled while loading', () => {
    const p = props({ isViewModalOpen: true, subscriptionLoading: 'ag1', viewingAgency: { ...agency, subscription: { status: 'expired' } } as unknown as Agency });
    render(<AgencyManagerDetail {...p} />);
    const activate = screen.getByText('admin:agencies.activateSubscription');
    expect((activate as HTMLButtonElement).disabled).toBe(true);
  });

  it('edit window: every field', async () => {
    const { container } = render(<AgencyManagerDetail {...props({ isEditModalOpen: true })} />);
    await screen.findByTestId('map-picker');
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('edit window: fields write the form, cancel closes, submit saves', async () => {
    const p = props({ isEditModalOpen: true });
    const { container } = render(<AgencyManagerDetail {...p} />);
    await screen.findByTestId('map-picker');
    const name = container.querySelector('input[type="text"]') as HTMLInputElement;
    fireEvent.change(name, { target: { value: 'New name' } });
    expect(p.setEditForm).toHaveBeenLastCalledWith({ ...form, name: 'New name' });
    const specialties = screen.getByPlaceholderText('admin:ui.agencyManagerDetail.residentialCommercialLuxuryProperties');
    fireEvent.change(specialties, { target: { value: 'A, B ,C' } });
    expect(p.setEditForm).toHaveBeenLastCalledWith({ ...form, specialties: ['A', 'B', 'C'] });
    fireEvent.click(screen.getByLabelText('admin:agencyManager.featuredAgency'));
    expect(p.setEditForm).toHaveBeenLastCalledWith({ ...form, isFeatured: false });
    fireEvent.click(screen.getByText('common:cancel'));
    expect(p.setIsEditModalOpen).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByText('common:saveChanges'));
    expect(p.handleUpdateAgency).toHaveBeenCalled();
  });
});
