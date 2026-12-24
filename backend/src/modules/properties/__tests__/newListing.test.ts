import { listingRoleOf, newListingData } from '../domain/newListing';

const seller = { _id: 'seller-1', name: 'Ana', email: 'ana@example.com', role: 'agent', agencyName: 'Ana Homes', agencyId: 'agency-1', licenseNumber: 'L-1' };
const build = (body: Record<string, unknown>, over: object = {}) =>
  newListingData({ body, spaceItems: undefined, seller, createdAsRole: 'agent', coordinates: {}, ...over });

describe('a new listing', () => {
  it('is created under the role picked, then the one in use, then the main one', () => {
    expect(listingRoleOf({ ...seller, activeRole: 'agent' }, 'private_seller')).toBe('private_seller');
    expect(listingRoleOf({ ...seller, activeRole: 'private_seller' }, 'admin')).toBe('private_seller');
    expect(listingRoleOf({ ...seller, activeRole: 'buyer' }, undefined)).toBe('agent');
    expect(listingRoleOf({ ...seller, role: 'buyer' }, undefined)).toBe('private_seller');
  });

  it('takes only the fields a client may set', () => {
    const data = build({ title: 'Flat', sellerId: 'someone-else', views: 99, isPromoted: true, villaApprovalStatus: 'approved' });
    expect(data).toMatchObject({ title: 'Flat', sellerId: 'seller-1' });
    expect(Object.keys(data)).not.toEqual(expect.arrayContaining(['views']));
    expect(data).not.toHaveProperty('isPromoted');
    expect(data).not.toHaveProperty('villaApprovalStatus');
  });

  it('carries the agency only when the agent posts as an agent', () => {
    expect(build({})).toMatchObject({ createdByAgencyName: 'Ana Homes', createdByAgencyId: 'agency-1', createdByLicenseNumber: 'L-1' });
    expect(build({}, { createdAsRole: 'private_seller' })).not.toHaveProperty('createdByAgencyName');
  });

  it('prefers the position found for the address and publishes villas at once', () => {
    expect(build({ lat: 1, lng: 2 })).toMatchObject({ lat: 1, lng: 2 });
    expect(build({ lat: 1, lng: 2 }, { coordinates: { lat: 42, lng: 21 } })).toMatchObject({ lat: 42, lng: 21 });
    expect(build({ propertyType: 'luxury-villa' })).toHaveProperty('villaApprovalStatus', 'approved');
  });
});
