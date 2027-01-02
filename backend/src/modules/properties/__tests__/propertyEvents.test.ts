process.env.SKIP_TEST_DB = 'true';

const everybody: [string, unknown][] = [];
const rooms: [string, string, unknown][] = [];
import { isOnlyCounting, isPublicListing, publicListing } from '../domain/propertyEvents';
import type { Server } from 'socket.io';
import { emitListingIngestProgress, emitPropertyUpdated, setupPropertySocket } from '../infrastructure/propertySocket';

const toEverybody = (event: string, data: unknown) => { everybody.push([event, data]); };
setupPropertySocket({
  emit: toEverybody,
  except: () => ({ emit: toEverybody }),
  to: (room: string) => ({ emit: (event: string, data: unknown) => { rooms.push([room, event, data]); } }),
} as unknown as Server);

const listing = { _id: 'p1', title: 'Flat', price: 100, status: 'active', sellerId: { _id: 'owner', email: 'owner@example.com', phone: '+1' }, createdByEmail: 'owner@example.com' };

beforeEach(() => { everybody.length = 0; rooms.length = 0; });

describe('what the site hears about a listing', () => {
  it('is only what the public page shows', () => {
    const shown = publicListing(listing);
    expect(shown).toMatchObject({ id: 'p1', title: 'Flat', sellerId: 'owner' });
    expect(JSON.stringify(shown)).not.toContain('example.com');
  });

  it('is nothing about drafts and villas under review', () => {
    expect(isPublicListing(listing)).toBe(true);
    expect(isPublicListing({ ...listing, status: 'draft' })).toBe(false);
    expect(isPublicListing({ ...listing, propertyType: 'luxury-villa', villaApprovalStatus: 'pending' })).toBe(false);
    expect(isPublicListing(null)).toBe(false);
  });

  it('tells a hidden listing only to its owner', () => {
    emitPropertyUpdated('p1', { ...listing, status: 'draft', title: 'Secret plan' });
    expect(JSON.stringify(everybody)).not.toContain('Secret plan');
    expect(rooms.some(([room, , data]) => room === 'user:owner' && JSON.stringify(data).includes('Secret plan'))).toBe(true);
  });

  it('does not announce views', () => {
    expect(isOnlyCounting({ views: 4, 'viewStats.totalViews': 4, updatedAt: 1 })).toBe(true);
    expect(isOnlyCounting({ views: 4, price: 5 })).toBe(false);
    expect(isOnlyCounting(undefined)).toBe(false);
  });

  it('shows the progress of an import to whoever runs it', () => {
    const progress = { phase: 'fetching' } as unknown as Parameters<typeof emitListingIngestProgress>[1];
    emitListingIngestProgress('source', progress, 'owner');
    emitListingIngestProgress('source', progress);
    expect(everybody).toEqual([]);
    expect(rooms.map(([room]) => room)).toEqual(['user:owner', 'staff:admin']);
  });
});
