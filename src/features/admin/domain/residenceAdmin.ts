/** Residences as the admin lists and limits them. */

export type AdminResidenceFilter = 'all' | 'public' | 'offline' | 'draft' | 'trial' | 'pass' | 'agency';
export type AdminResidenceState = 'none' | 'trial' | 'active' | 'included' | 'agency' | 'expired';

export interface AdminResidence {
  id: string;
  name: string;
  slug: string;
  city: string;
  status: 'draft' | 'published' | 'archived';
  state: AdminResidenceState;
  publicNow: boolean;
  visibleUntil: string | null;
  owner: { name: string; email: string } | null;
  agency: { id: string; name: string } | null;
  buildings: { used: number; limit: number; adminLimit: number | null };
}

export interface AdminResidenceList {
  items: AdminResidence[];
  total: number;
  page: number;
  pageSize: number;
  includedBuildings: number;
}

export interface AgencyResidenceAllowance {
  agencyId: string;
  agencyName?: string;
  subscribed: boolean;
  yearStart: string | null;
  yearEnd: string | null;
  perYear: number;
  extra: number;
  used: number;
  allowed: number;
  left: number;
  coveredUntil: string | null;
}
