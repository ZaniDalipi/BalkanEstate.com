import { apiRequest } from '@/src/shared/api';
import type { AgencyListings, OwnListings } from '@/src/features/my-plan';

/** Whose listings staff look at and change. */
export interface ListingsOf { kind: 'user' | 'agency'; id: string }
export type ListingAmount = { of: 'user'; own: OwnListings; agency: AgencyListings | null } | { of: 'agency'; agency: AgencyListings };
export interface ListingChange { add?: number; used?: number; reason?: string; tell: boolean }

interface Answer { own?: OwnListings; agency?: AgencyListings | null }

const pathOf = ({ kind, id }: ListingsOf) => `/admin/${kind === 'user' ? 'users' : 'agencies'}/${encodeURIComponent(id)}/listings`;

const read = ({ kind }: ListingsOf, { own, agency }: Answer): ListingAmount => {
  if (kind === 'user' && own) return { of: 'user', own, agency: agency ?? null };
  if (kind === 'agency' && agency) return { of: 'agency', agency };
  throw new Error('The listings are missing in the answer');
};

export const getListingAmount = async (of: ListingsOf): Promise<ListingAmount> => read(of, await apiRequest<Answer>(pathOf(of), { requiresAuth: true }));

export const changeListingAmount = async (of: ListingsOf, change: ListingChange): Promise<ListingAmount> =>
  read(of, await apiRequest<Answer>(pathOf(of), { method: 'PATCH', body: change, requiresAuth: true }));
