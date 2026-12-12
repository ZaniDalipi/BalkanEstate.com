/** The seller's own listings: which of the loaded ones show, in what order, and who may move them. */
import type { Property, PropertyStatus } from '@/src/shared/types';

export type RoleFilter = 'all' | 'private_seller' | 'agent';
export type ListingTypeFilter = 'all' | 'sale' | 'rent';

export interface MyListingsFilter {
    search: string;
    status: PropertyStatus | 'all';
    role: RoleFilter;
    listingType: ListingTypeFilter;
}

/** Active first; the rest by how far along they are. */
const STATUS_ORDER: Record<string, number> = { active: 1, pending: 2, rented: 3, draft: 4, sold: 5 };

const toTimestamp = (value: unknown): number => {
    if (!value) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return new Date(value).getTime();
    if (value instanceof Date) return value.getTime();
    return 0;
};

/** The newer of when it was renewed and when it was created. */
const freshness = (p: Property) => Math.max(toTimestamp(p.lastRenewed), toTimestamp(p.createdAt));

const matchesSearch = (p: Property, term: string) =>
    !!(p.propertyId?.toLowerCase().includes(term)
        || p.title?.toLowerCase().includes(term)
        || p.address?.toLowerCase().includes(term)
        || p.city?.toLowerCase().includes(term));

/**
 * The loaded listings that match the filters, active first and newest first
 * within a status. The server filters too; this keeps what is already loaded
 * in step while the next answer is on its way.
 */
export const visibleMyListings = (listings: Property[], f: MyListingsFilter): Property[] => {
    const term = f.search.trim().toLowerCase();
    return listings
        .filter(p => !term || matchesSearch(p, term))
        .filter(p => f.listingType === 'all' || (p.listingType || 'sale') === f.listingType)
        .filter(p => f.role === 'all' || p.createdAsRole === f.role)
        .filter(p => f.status === 'all' || p.status === f.status)
        .sort((a, b) => {
            const byStatus = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
            // `!== 0`, not `||`: an unknown status (NaN) is left where it falls, as before.
            return byStatus !== 0 ? byStatus : freshness(b) - freshness(a);
        });
};

/**
 * Whether the seller may post or move listings under an agency. Mirrors the
 * server-side eligibility check in reassignPropertyRole.
 */
export const canActAsAgent = (user: {
    role?: string;
    availableRoles?: string[];
    agentId?: string;
    licenseNumber?: string;
    agencyId?: string;
} | null): boolean => !!user && (
    user.role === 'agent'
    || (user.availableRoles?.includes('agent') ?? false)
    || !!user.agentId
    || !!user.licenseNumber
    || !!user.agencyId
);

/** An agency listing moves back to private; any other moves to the agency. */
export const reassignTarget = (createdAsRole: string | undefined): 'agent' | 'private_seller' =>
    (createdAsRole === 'agent' ? 'private_seller' : 'agent');
