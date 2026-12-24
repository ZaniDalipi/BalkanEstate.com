/** Admin › Business listings: the directory table and removal. */
import { apiRequest } from '@/src/infrastructure/api';

/** A page of listings, typed by the caller (the business directory owns the listing type). */
export const getAdminBusinessListings = <Listing>(params: URLSearchParams) =>
  apiRequest<{ listings?: Listing[]; total?: number; totalPages?: number }>(
    `/admin/business-listings?${params}`,
    { requiresAuth: true }
  );

export const deleteAdminBusinessListing = (id: string) =>
  apiRequest(`/admin/business-listings/${id}`, { method: 'DELETE', requiresAuth: true });
