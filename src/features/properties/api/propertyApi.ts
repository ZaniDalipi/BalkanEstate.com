// Properties API module
// Handles all property-related API calls

import { tourRoomsPayload } from '@/src/shared/utils/tourRooms';
import { apiRequest, tokenService, uploadRequest } from '@/src/shared/api';
import { BALKAN_COUNTRIES } from '@/constants/countries';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import type { Property, Filters, UserRole } from '@/src/shared/types';
import { buildConstructionFields } from '@/shared/property/construction';
import { copyTypeAttributes } from '@/shared/property/typeAttributes';
import { resolveTotalArea } from '@/shared/property/area';
import { eventSearchParams } from '@/src/features/listing-events/utils/eventSearchParams';

// --- Transformers ---

export function transformBackendProperty(backendProp: any): Property {
  const seller = backendProp.sellerId || {};
  const sellerId = typeof seller === 'object' ? (seller.id || seller._id || '') : seller;

  return {
    id: backendProp.id || backendProp._id,
    sellerId: String(sellerId),
    isMine: backendProp.isMine === true,
    status: backendProp.status,
    title: backendProp.title,
    soldAt: backendProp.soldAt ? new Date(backendProp.soldAt).getTime() : undefined,
    price: backendProp.price,
    isNegotiable: backendProp.isNegotiable,
    address: backendProp.address,
    city: backendProp.city,
    country: backendProp.country,
    ...(backendProp.nextOpenHouse ? { nextOpenHouse: backendProp.nextOpenHouse } : {}),
    ...(backendProp.auction ? { auction: backendProp.auction } : {}),
    // Room counts, open-plan area, parking and floors, read from the type
    // table so a newly added attribute cannot be dropped here.
    ...copyTypeAttributes(backendProp),
    // A record whose total-area box was left empty while its gross/net,
    // land/building or open-plan area was filled in is backfilled from that
    // breakdown, so the page never shows "0 m²" next to a real measurement.
    sqft: resolveTotalArea(backendProp),
    // Ingestion boundary: a status the client does not know becomes 'ready',
    // and an unusable completion year is dropped rather than carried into the
    // UI as a promise nobody can render.
    ...buildConstructionFields({
      constructionStatus: backendProp.constructionStatus,
      expectedCompletionYear: backendProp.expectedCompletionYear,
      yearBuilt: backendProp.yearBuilt,
    }),
    description: backendProp.description,
    specialFeatures: backendProp.specialFeatures || [],
    materials: backendProp.materials || [],
    amenities: backendProp.amenities || [],
    tourUrl: backendProp.tourUrl,
    virtualTour360Url: backendProp.virtualTour360Url,
    hasVirtualTour360: backendProp.hasVirtualTour360 || false,
    tourRooms: backendProp.tourRooms,
    videoUrl: backendProp.videoUrl,
    imageUrl: backendProp.imageUrl,
    images: backendProp.images || [],
    lat: backendProp.lat,
    lng: backendProp.lng,
    seller: {
      type: backendProp.createdAsRole === 'agent' ? 'agent' : 'private',
      name: typeof seller === 'object' ? seller.name : '',
      phone: typeof seller === 'object' ? seller.phone : '',
      avatarUrl: typeof seller === 'object' ? seller.avatarUrl : undefined,
      avatarOptions: typeof seller === 'object' ? seller.avatarOptions : undefined,
      gender: typeof seller === 'object' ? seller.gender : undefined,
      agencyName: typeof seller === 'object' ? seller.agencyName : undefined,
      agencyLogo: typeof seller === 'object' ? seller.agencyLogo : undefined,
      agencyId: typeof seller === 'object' ? seller.agencyId : undefined,
      agentId: typeof seller === 'object' ? seller.agentId : undefined,
    },
    propertyId: backendProp.propertyId,
    propertyType: backendProp.propertyType,
    floorplanUrl: backendProp.floorplanUrl,
    floorplans: backendProp.floorplans,
    createdAt: new Date(backendProp.createdAt).getTime(),
    lastRenewed: new Date(backendProp.lastRenewed).getTime(),
    views: backendProp.views || 0,
    saves: backendProp.saves || 0,
    inquiries: backendProp.inquiries || 0,
    createdAsRole: backendProp.createdAsRole as Property['createdAsRole'],
    listingType: backendProp.listingType || 'sale',
    rentPeriod: backendProp.rentPeriod,
    securityDeposit: backendProp.securityDeposit,
    minimumLeaseDuration: backendProp.minimumLeaseDuration,
    maximumLeaseDuration: backendProp.maximumLeaseDuration,
    availableFrom: backendProp.availableFrom ? new Date(backendProp.availableFrom).getTime() : undefined,
    utilitiesIncluded: backendProp.utilitiesIncluded,
    internetIncluded: backendProp.internetIncluded,
    tenantRequirements: backendProp.tenantRequirements,
    maxOccupants: backendProp.maxOccupants,
    rentedAt: backendProp.rentedAt ? new Date(backendProp.rentedAt).getTime() : undefined,
    rentedUntil: backendProp.rentedUntil ? new Date(backendProp.rentedUntil).getTime() : undefined,
    furnishing: backendProp.furnishing,
    heatingType: backendProp.heatingType,
    condition: backendProp.condition,
    viewType: backendProp.viewType,
    energyRating: backendProp.energyRating,
    hasBalcony: backendProp.hasBalcony,
    hasGarden: backendProp.hasGarden,
    hasElevator: backendProp.hasElevator,
    hasSecurity: backendProp.hasSecurity,
    hasAirConditioning: backendProp.hasAirConditioning,
    hasPool: backendProp.hasPool,
    petsAllowed: backendProp.petsAllowed,
    distanceToCenter: backendProp.distanceToCenter,
    distanceToSea: backendProp.distanceToSea,
    distanceToSchool: backendProp.distanceToSchool,
    distanceToHospital: backendProp.distanceToHospital,
    isPromoted: backendProp.isPromoted || false,
    promotionTier: backendProp.promotionTier,
    promotionStartDate: backendProp.promotionStartDate
      ? new Date(backendProp.promotionStartDate).getTime()
      : undefined,
    promotionEndDate: backendProp.promotionEndDate
      ? new Date(backendProp.promotionEndDate).getTime()
      : undefined,
    hasUrgentBadge: backendProp.hasUrgentBadge || false,
    orientation: backendProp.orientation,
    visitAvailability: backendProp.visitAvailability,
    // Luxury-villa daily-rental fields (kept in sync with services/apiService.ts)
    checkInTime: backendProp.checkInTime,
    checkOutTime: backendProp.checkOutTime,
    cleaningFee: backendProp.cleaningFee,
    cancellationPolicy: backendProp.cancellationPolicy,
    breakfastIncluded: backendProp.breakfastIncluded,
    towelsIncluded: backendProp.towelsIncluded,
    parkingIncluded: backendProp.parkingIncluded,
    source: backendProp.source,
    sourceUrl: backendProp.sourceUrl,
    sourceFetchedAt: backendProp.sourceFetchedAt ? new Date(backendProp.sourceFetchedAt).getTime() : undefined,
  };
}

export function transformToBackendProperty(frontendProp: Property): any {
  const result: any = {
    status: frontendProp.status,
    title: frontendProp.title,
    // Both are sent by services/apiService.ts's transformer; without them here
    // the "By Negotiation" price label and the seller's own reference ID are
    // silently lost on whichever path uses this module.
    propertyId: frontendProp.propertyId,
    isNegotiable: frontendProp.isNegotiable,
    price: frontendProp.price,
    address: frontendProp.address,
    city: frontendProp.city,
    country: frontendProp.country,
    ...copyTypeAttributes(frontendProp as unknown as Record<string, unknown>),
    sqft: resolveTotalArea(frontendProp as unknown as Record<string, unknown>),
    ...buildConstructionFields({
      constructionStatus: frontendProp.constructionStatus,
      expectedCompletionYear: frontendProp.expectedCompletionYear,
      yearBuilt: frontendProp.yearBuilt,
    }),
    description: frontendProp.description,
    specialFeatures: frontendProp.specialFeatures,
    materials: frontendProp.materials,
    amenities: frontendProp.amenities,
    imageUrl: frontendProp.imageUrl,
    images: frontendProp.images,
    lat: frontendProp.lat,
    lng: frontendProp.lng,
    propertyType: frontendProp.propertyType,
    createdAsRole: frontendProp.createdAsRole,
    listingType: frontendProp.listingType || 'sale',
    // Always include boolean amenities (default to false if undefined)
    hasBalcony: frontendProp.hasBalcony ?? false,
    hasGarden: frontendProp.hasGarden ?? false,
    hasElevator: frontendProp.hasElevator ?? false,
    hasSecurity: frontendProp.hasSecurity ?? false,
    hasAirConditioning: frontendProp.hasAirConditioning ?? false,
    hasPool: frontendProp.hasPool ?? false,
    petsAllowed: frontendProp.petsAllowed ?? false,
    // Always include virtual tour flag
    hasVirtualTour360: frontendProp.hasVirtualTour360 ?? false,
  };

  // Rental-specific fields - always include all fields for rent listings
  if (frontendProp.listingType === 'rent') {
    result.rentPeriod = frontendProp.rentPeriod || 'monthly';
    result.securityDeposit = frontendProp.securityDeposit ?? 0;
    result.minimumLeaseDuration = frontendProp.minimumLeaseDuration ?? 1;
    result.maximumLeaseDuration = frontendProp.maximumLeaseDuration ?? 12;
    result.utilitiesIncluded = frontendProp.utilitiesIncluded ?? false;
    result.internetIncluded = frontendProp.internetIncluded ?? false;
    result.tenantRequirements = frontendProp.tenantRequirements || [];
    result.maxOccupants = frontendProp.maxOccupants ?? 1;
    if (frontendProp.availableFrom) {
      result.availableFrom = new Date(frontendProp.availableFrom).toISOString();
    }
  }

  // Luxury-villa daily-rental fields (kept in sync with services/apiService.ts)
  if (frontendProp.propertyType === 'luxury-villa' && frontendProp.listingType === 'rent') {
    result.checkInTime = frontendProp.checkInTime || '14:00';
    result.checkOutTime = frontendProp.checkOutTime || '11:00';
    result.cleaningFee = Number(frontendProp.cleaningFee) || 0;
    result.breakfastIncluded = frontendProp.breakfastIncluded ?? false;
    result.towelsIncluded = frontendProp.towelsIncluded ?? false;
    result.parkingIncluded = frontendProp.parkingIncluded ?? false;
    if (frontendProp.cancellationPolicy) {
      result.cancellationPolicy = frontendProp.cancellationPolicy;
    }
  }

  // URL fields
  if (frontendProp.tourUrl) result.tourUrl = frontendProp.tourUrl;
  if (frontendProp.virtualTour360Url !== undefined) result.virtualTour360Url = frontendProp.virtualTour360Url;
  if (frontendProp.virtualTour360Url || frontendProp.tourRooms?.length) result.hasVirtualTour360 = true;
  // Absent leaves the saved rooms as they are.
  if (frontendProp.tourRooms) result.tourRooms = tourRoomsPayload(frontendProp.tourRooms);
  if (frontendProp.videoUrl) result.videoUrl = frontendProp.videoUrl;
  if (frontendProp.floorplanUrl) result.floorplanUrl = frontendProp.floorplanUrl;
  // Every floor's plan; an empty list removes them.
  if (frontendProp.floorplans) result.floorplans = frontendProp.floorplans.map(({ url, label, publicId }) => ({ url, label, publicId }));

  // Floor info is carried by `copyTypeAttributes` above, which keeps a ground
  // floor's honest 0 rather than dropping it as this block used to.

  // Advanced property features
  if (frontendProp.furnishing && frontendProp.furnishing !== 'any') {
    result.furnishing = frontendProp.furnishing;
  }
  if (frontendProp.heatingType && frontendProp.heatingType !== 'any') {
    result.heatingType = frontendProp.heatingType;
  }
  if (frontendProp.condition && frontendProp.condition !== 'any') {
    result.condition = frontendProp.condition;
  }
  if (frontendProp.viewType && frontendProp.viewType !== 'any') {
    result.viewType = frontendProp.viewType;
  }
  if (frontendProp.energyRating && frontendProp.energyRating !== 'any') {
    result.energyRating = frontendProp.energyRating;
  }
  if (frontendProp.orientation && frontendProp.orientation !== 'any') {
    result.orientation = frontendProp.orientation;
  }
  if (frontendProp.visitAvailability) {
    result.visitAvailability = frontendProp.visitAvailability;
  }
  // Optional open houses picked when creating the listing
  if (frontendProp.openHouses && frontendProp.openHouses.length > 0) {
    result.openHouses = frontendProp.openHouses;
  }
  // Optional auction: an object sets it, null removes it, absent leaves it.
  if (frontendProp.auction !== undefined) {
    result.auction = frontendProp.auction;
  }

  // Distance fields
  if (frontendProp.distanceToCenter !== undefined)
    result.distanceToCenter = frontendProp.distanceToCenter;
  if (frontendProp.distanceToSea !== undefined) result.distanceToSea = frontendProp.distanceToSea;
  if (frontendProp.distanceToSchool !== undefined)
    result.distanceToSchool = frontendProp.distanceToSchool;
  if (frontendProp.distanceToHospital !== undefined)
    result.distanceToHospital = frontendProp.distanceToHospital;

  return result;
}

// --- API Functions ---

type ExtraParams = Record<string, string | string[]>;

/** Adds the listing search's query parameters; an extra that is a list repeats its parameter. */
function addSearchParams(params: URLSearchParams, filters?: Filters, extra: ExtraParams = {}): void {
  for (const [key, value] of Object.entries(extra)) {
    for (const one of [value].flat()) params.append(key, one);
  }
  if (!filters) return;
  if (filters.query) params.append('query', filters.query);
  // Listings store the country's name, filters hold its key.
  const country = BALKAN_COUNTRIES[filters.country];
  if (country) params.append('country', country.name);
  if (filters.minPrice != null) params.append('minPrice', filters.minPrice.toString());
  if (filters.maxPrice != null) params.append('maxPrice', filters.maxPrice.toString());
  if (filters.beds != null) params.append('beds', filters.beds.toString());
  if (filters.baths != null) params.append('baths', filters.baths.toString());
  if (filters.livingRooms != null) params.append('livingRooms', filters.livingRooms.toString());
  if (filters.minSqft != null) params.append('minSqft', filters.minSqft.toString());
  if (filters.maxSqft != null) params.append('maxSqft', filters.maxSqft.toString());
  if (filters.sortBy) params.append('sortBy', filters.sortBy);
  if (filters.sellerType && filters.sellerType !== 'any')
    params.append('sellerType', filters.sellerType);
  if (filters.propertyType && filters.propertyType !== 'any')
    params.append('propertyType', filters.propertyType);
  if (filters.listingType && filters.listingType !== 'any')
    params.append('listingType', filters.listingType);
  if (filters.minPricePerSqm !== null && filters.minPricePerSqm !== undefined)
    params.append('minPricePerSqm', filters.minPricePerSqm.toString());
  if (filters.maxPricePerSqm !== null && filters.maxPricePerSqm !== undefined)
    params.append('maxPricePerSqm', filters.maxPricePerSqm.toString());
  if (filters.maxDaysListed !== null && filters.maxDaysListed !== undefined)
    params.append('maxDaysListed', filters.maxDaysListed.toString());
  if (filters.hasDiscount === true)
    params.append('hasDiscount', 'true');
  if (filters.hasPriceIncrease === true)
    params.append('hasPriceIncrease', 'true');
  // Optional open house / auction filters
  for (const [key, value] of eventSearchParams(filters, new Date())) params.append(key, value);
}

export const getProperties = async (
  filters?: Filters,
  options?: {
    limit?: number;
    extra?: ExtraParams;
    signal?: AbortSignal;
  }
): Promise<Property[]> => {
  // Add limit parameter - default to 1000 to get all properties for map/saved searches
  const params = new URLSearchParams({ limit: String(options?.limit || 1000) });
  addSearchParams(params, filters, options?.extra);

  const response = await apiRequest<{ properties: any[]; pagination: any }>(`/properties?${params}`, { signal: options?.signal });
  return response.properties.map(transformBackendProperty);
};

export interface MapClustersAnswer {
  /** Every match in the area, drawn as a pin or counted in a cluster. */
  total: number;
  clusters: MapCluster[];
  /** Matches with a pin of their own: promoted, or alone in their spot. */
  listings: Property[];
}

/** Counts per spot for a map view with too many matches to draw one by one. */
export const getMapClusters = async (
  filters: Filters,
  options: { extra?: ExtraParams; signal?: AbortSignal } = {}
): Promise<MapClustersAnswer> => {
  const params = new URLSearchParams();
  addSearchParams(params, filters, options.extra);
  const answer = await apiRequest<{ total: number; clusters: MapCluster[]; listings: unknown[] }>(
    `/properties/map-clusters?${params}`,
    { signal: options.signal }
  );
  return { ...answer, listings: answer.listings.map(transformBackendProperty) };
};

export const getProperty = async (id: string): Promise<Property> => {
  // Sellers see their own drafts and listings awaiting review.
  const response = await apiRequest<{ property: any }>(`/properties/${id}`, { requiresAuth: tokenService.isSignedIn() });
  return transformBackendProperty(response.property);
};

export const getPropertiesBySellerId = async (sellerId: string): Promise<Property[]> => {
  // Fetch active, sold, and rented properties for the seller
  const [activeResponse, soldResponse, rentedResponse] = await Promise.all([
    apiRequest<{ properties: any[]; pagination: any }>(`/properties?sellerId=${sellerId}&status=active&limit=1000`),
    apiRequest<{ properties: any[]; pagination: any }>(`/properties?sellerId=${sellerId}&status=sold&limit=1000`),
    apiRequest<{ properties: any[]; pagination: any }>(`/properties?sellerId=${sellerId}&status=rented&limit=1000`),
  ]);

  const allProperties = [
    ...activeResponse.properties,
    ...soldResponse.properties,
    ...rentedResponse.properties,
  ];

  return allProperties.map(transformBackendProperty);
};

export const createProperty = async (
  propertyData: Property
): Promise<{ property: Property; updatedSubscription?: any }> => {
  const backendPropertyData = transformToBackendProperty(propertyData);
  const response = await apiRequest<{ property: any; updatedSubscription?: any }>('/properties', {
    method: 'POST',
    body: backendPropertyData,
    requiresAuth: true,
  });

  return {
    property: transformBackendProperty(response.property),
    updatedSubscription: response.updatedSubscription,
  };
};

export const updateProperty = async (propertyData: Property): Promise<Property> => {
  const backendPropertyData = transformToBackendProperty(propertyData);
  const response = await apiRequest<{ property: any }>(`/properties/${propertyData.id}`, {
    method: 'PUT',
    body: backendPropertyData,
    requiresAuth: true,
  });

  return transformBackendProperty(response.property);
};

export const deleteProperty = async (
  propertyId: string
): Promise<{ updatedSubscription?: any }> => {
  const response = await apiRequest<{ message: string; updatedSubscription?: any }>(
    `/properties/${propertyId}`,
    {
      method: 'DELETE',
      requiresAuth: true,
    }
  );

  return { updatedSubscription: response.updatedSubscription };
};

export const markPropertyAsSold = async (propertyId: string): Promise<Property> => {
  const response = await apiRequest<{ property: any }>(`/properties/${propertyId}/mark-sold`, {
    method: 'PATCH',
    requiresAuth: true,
  });

  return transformBackendProperty(response.property);
};

/**
 * Reassign a listing's posting role between private seller and agent/agency.
 * Moving to 'agent' snapshots the user's current agency credentials onto the
 * listing; moving to 'private_seller' strips them.
 */
export const reassignPropertyRole = async (
  propertyId: string,
  role: 'agent' | 'private_seller'
): Promise<{ property: Property; updatedSubscription?: any }> => {
  const response = await apiRequest<{ property: any; updatedSubscription?: any }>(
    `/properties/${propertyId}/reassign-role`,
    {
      method: 'PATCH',
      body: { role },
      requiresAuth: true,
    }
  );

  return {
    property: transformBackendProperty(response.property),
    updatedSubscription: response.updatedSubscription,
  };
};

export const getMyListings = async (role?: 'agent' | 'private_seller'): Promise<Property[]> => {
  const url = role ? `/properties/my/listings?role=${role}` : '/properties/my/listings';
  const response = await apiRequest<{ properties: any[] }>(url, { requiresAuth: true });
  return response.properties.map(transformBackendProperty);
};

export interface MyListingsFilters {
  status?: string;
  listingType?: 'sale' | 'rent';
  role?: 'agent' | 'private_seller';
  search?: string;
}

export interface MyListingsCounts {
  all: number;
  sale: number;
  rent: number;
  private_seller: number;
  agent: number;
}

export interface MyListingsPage {
  properties: Property[];
  total: number;
  hasMore: boolean;
  /** Counts across all of the user's listings; only on the first page (offset 0) */
  counts?: MyListingsCounts;
}

/**
 * One chunk of the current user's listings, filtered and sorted on the server
 * (active first, then newest renewed/created).
 */
export const getMyListingsPage = async (
  params: MyListingsFilters & { offset: number; limit: number }
): Promise<MyListingsPage> => {
  const qs = new URLSearchParams({ offset: String(params.offset), limit: String(params.limit) });
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (params.listingType) qs.set('listingType', params.listingType);
  if (params.role) qs.set('role', params.role);
  if (params.search?.trim()) qs.set('search', params.search.trim());

  const response = await apiRequest<{
    properties: any[];
    pagination: { total: number; hasMore: boolean };
    counts?: MyListingsCounts;
  }>(`/properties/my/listings?${qs.toString()}`, { requiresAuth: true });

  return {
    properties: response.properties.map(transformBackendProperty),
    total: response.pagination.total,
    hasMore: response.pagination.hasMore,
    counts: response.counts,
  };
};

export const renewProperty = async (
  propertyId: string
): Promise<{
  success: boolean;
  message: string;
  property?: Property;
  lastRenewed?: string;
  canRenewAt?: string;
  code?: string;
  hoursRemaining?: number;
  minutesRemaining?: number;
}> => {
  return apiRequest(`/properties/${propertyId}/renew`, {
    method: 'PATCH',
    requiresAuth: true,
  });
};

// --- Image Upload ---

export interface UploadedImage {
  url: string;
  publicId: string;
  tag: string;
}

export const uploadPropertyImages = async (
  images: File[],
  propertyId?: string
): Promise<UploadedImage[]> => {
  const formData = new FormData();
  images.forEach((image) => {
    formData.append('images', image);
  });

  if (propertyId) {
    formData.append('propertyId', propertyId);
  }

  const endpoint = propertyId
    ? `/properties/${propertyId}/upload-images`
    : '/properties/upload-images';

  const response = await uploadRequest<{ images: UploadedImage[] }>(endpoint, formData);
  return response.images;
};
