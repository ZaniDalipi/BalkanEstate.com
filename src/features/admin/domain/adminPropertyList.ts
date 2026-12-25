/**
 * Rules for the admin property table: photos, the page request, the edit
 * form, the map pin check, what a save sends, promotion, counts and labels.
 * Pure: no React, no requests.
 */
import type { Property, PropertyEditForm } from './adminProperty';

/** How long a promotion from the admin table lasts. */
const PROMOTION_MS = 7 * 24 * 60 * 60 * 1000;

/** The listing's main photo: its cover, else its first photo, else none. */
export const getPropertyImage = (property: Property): string | null => {
  if (property.imageUrl) {
    return property.imageUrl;
  }
  if (property.images && property.images.length > 0 && property.images[0]?.url) {
    return property.images[0].url;
  }
  return null;
};

/** Every photo of the listing once, the cover first. */
export const getAllPropertyImages = (property: Property): string[] => {
  const allImages: string[] = [];

  if (property.imageUrl) {
    allImages.push(property.imageUrl);
  }

  if (property.images && property.images.length > 0) {
    property.images.forEach(img => {
      if (img?.url && !allImages.includes(img.url)) {
        allImages.push(img.url);
      }
    });
  }

  return allImages;
};

export interface PropertyListFilters {
  status: string;
  type: string;
  promoted: string;
  search: string;
}

/** The query for one page of 15; "all" filters and an empty search are left out. */
export const propertyPageParams = (page: number, f: PropertyListFilters): URLSearchParams =>
  new URLSearchParams({
    page: page.toString(),
    limit: '15',
    ...(f.status !== 'all' && { status: f.status }),
    ...(f.type !== 'all' && { propertyType: f.type }),
    ...(f.promoted !== 'all' && { isPromoted: f.promoted }),
    ...(f.search && { search: f.search }),
  });

/** The edit form before any listing is opened. */
export const emptyPropertyEditForm = (year: number): PropertyEditForm => ({
  title: '',
  price: 0,
  status: 'active',
  address: '',
  city: '',
  country: '',
  beds: 0,
  baths: 0,
  livingRooms: 0,
  sqft: 0,
  yearBuilt: year,
  parking: 0,
  propertyType: 'house',
  description: '',
  isPromoted: false,
  lat: 0,
  lng: 0,
});

/** A listing as the edit form starts, with the older field names and defaults as fallbacks. */
export const propertyEditFormFrom = (property: Property, year: number): PropertyEditForm => ({
  title: property.title || '',
  price: property.price || 0,
  status: property.status,
  address: property.address || '',
  city: property.city || '',
  country: property.country || '',
  beds: property.beds || property.bedrooms || 0,
  baths: property.baths || property.bathrooms || 0,
  livingRooms: property.livingRooms || 0,
  sqft: property.sqft || property.area || 0,
  yearBuilt: property.yearBuilt || year,
  parking: property.parking || 0,
  propertyType: property.propertyType || 'house',
  description: property.description || '',
  isPromoted: property.isPromoted || false,
  lat: property.lat ?? 0,
  lng: property.lng ?? 0,
});

/**
 * The form's map pin: `valid` (send it), `unset` (0,0: keep the stored one)
 * or `invalid` (half-typed or out of range: refuse the save).
 */
export const pinState = (lat: number, lng: number): 'valid' | 'unset' | 'invalid' => {
  const valid =
    Number.isFinite(lat) && Number.isFinite(lng) &&
    Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0);
  if (valid) return 'valid';
  return lat !== 0 || lng !== 0 ? 'invalid' : 'unset';
};

/** What a save sends: never the price (only the owner changes it), the pin only when valid. */
export const propertyUpdateBody = (editForm: PropertyEditForm, withPin: boolean) => {
  const { price: _price, lat, lng, ...rest } = editForm;
  return withPin ? { ...rest, lat, lng } : rest;
};

/** A row after the admin promotes it for a week (standard tier unless it has one) or ends its promotion. */
export const withPromotion = (p: Property, promoting: boolean, now: Date) => ({
  ...p,
  isPromoted: promoting,
  promotionTier: promoting ? (p.promotionTier ?? 'standard') : undefined,
  promotionStartDate: promoting ? now : undefined,
  promotionEndDate: promoting ? new Date(now.getTime() + PROMOTION_MS) : undefined,
});

/** The counts above the table: the total from the server, the rest on this page. */
export const propertyListStats = (properties: Property[], total: number) => ({
  total,
  active: properties.filter(p => p.status === 'active').length,
  pending: properties.filter(p => p.status === 'pending').length,
  promoted: properties.filter(p => p.isPromoted).length,
});

export const formatAdminPrice = (price: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(price);

/**
 * Includes the exact time (hour and minute) alongside the date — listings
 * show created/updated timestamps, so admins can see precisely when each
 * happened, not just the day.
 */
export const formatAdminDateTime = (dateString: string) =>
  new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const propertyStatusBadge = (status: string) => {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'sold':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  house: 'House',
  apartment: 'Apartment',
  villa: 'Villa',
  land: 'Land',
  commercial: 'Commercial',
  other: 'Other',
};

export const propertyTypeLabel = (type: string) => PROPERTY_TYPE_LABELS[type] || type;
