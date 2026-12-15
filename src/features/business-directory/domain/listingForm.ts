/**
 * The business listing form's rules, shared by the create and edit forms:
 * the starting values, the validation order, the list limits, and the
 * request bodies. Create sends only the fields that are filled; update sends
 * every field, cleared ones empty, so the server removes them.
 */
import type {
  BusinessCategory, BusinessListing, CreateBusinessListingData, ListingType, PaymentMethod,
} from '@/src/shared/types/businessListing.types';

export type FieldErrorKey = 'name' | 'category' | 'contactPhone' | 'country' | 'city';

export const LISTING_FORM_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

/** How many entries each list takes. */
export const LIST_LIMITS = { services: 20, languages: 10, serviceAreas: 20, paymentMethods: 10 } as const;

/** What the form holds; also what it keeps on this device as a draft (files are not kept). */
export interface ListingFormValues {
  listingType: ListingType;
  formData: CreateBusinessListingData;
  /** Phone fields as E.164 strings. */
  contactPhone: string;
  whatsappPhone: string;
  viberPhone: string;
  lat: number;
  lng: number;
}

/** The edit form's draft adds the listing's visibility. */
export interface ListingEditValues extends ListingFormValues {
  isActive: boolean;
}

export const emptyListingFormData = (phone = '', email = ''): CreateBusinessListingData => ({
  name: '',
  description: '',
  category: '' as BusinessCategory,
  services: [],
  contactPhone: phone,
  contactEmail: email,
  website: '',
  address: '',
  city: '',
  country: '',
  whatsapp: '',
  viber: '',
  languages: [],
  yearEstablished: undefined,
  licenseNumber: '',
  serviceAreas: [],
  priceRange: undefined,
  paymentMethods: [],
  socialMedia: { facebook: '', instagram: '', linkedin: '', tiktok: '' },
  businessHours: {},
});

/** A new listing, with the owner's phone and email filled in. */
export const emptyListingValues = (phone = '', email = ''): ListingFormValues => ({
  listingType: 'business',
  formData: emptyListingFormData(phone, email),
  contactPhone: phone,
  whatsappPhone: '',
  viberPhone: '',
  lat: 0,
  lng: 0,
});

/** A published listing as the edit form starts it. */
export const listingToValues = (listing: BusinessListing): ListingEditValues => ({
  listingType: listing.listingType,
  formData: {
    name: listing.name,
    description: listing.description || '',
    category: listing.category,
    customCategory: listing.customCategory || '',
    services: listing.services || [],
    contactPhone: listing.contactPhone,
    contactEmail: listing.contactEmail || '',
    website: listing.website || '',
    address: listing.address || '',
    city: listing.city,
    country: listing.country,
    whatsapp: listing.whatsapp || '',
    viber: listing.viber || '',
    languages: listing.languages || [],
    yearEstablished: listing.yearEstablished,
    licenseNumber: listing.licenseNumber || '',
    serviceAreas: listing.serviceAreas || [],
    priceRange: listing.priceRange,
    paymentMethods: listing.paymentMethods || [],
    socialMedia: {
      facebook: listing.socialMedia?.facebook || '',
      instagram: listing.socialMedia?.instagram || '',
      linkedin: listing.socialMedia?.linkedin || '',
      tiktok: listing.socialMedia?.tiktok || '',
    },
    businessHours: listing.businessHours || {},
  },
  contactPhone: listing.contactPhone || '',
  whatsappPhone: listing.whatsapp || '',
  viberPhone: listing.viber || '',
  lat: listing.latitude || 0,
  lng: listing.longitude || 0,
  isActive: listing.isActive,
});

/** Whether any day has opening hours. */
export const hasHours = (hours: CreateBusinessListingData['businessHours']): boolean =>
  !!hours && Object.values(hours).some(Boolean);

/** Whether the map pin has been placed (0/0 means "not yet"). */
export const hasPin = (lat: number, lng: number): boolean => lat !== 0 && lng !== 0;

/**
 * The first missing required field, in the order the form asks for them.
 * `phoneLocalDigits` are the phone's digits without the country code.
 */
export function firstInvalidField(formData: CreateBusinessListingData, phoneLocalDigits: string): FieldErrorKey | null {
  if (!formData.name.trim()) return 'name';
  if (!formData.category) return 'category';
  if (!phoneLocalDigits || phoneLocalDigits.length < 6) return 'contactPhone';
  if (!formData.country.trim()) return 'country';
  if (!formData.city.trim()) return 'city';
  return null;
}

/** The translation key of a field's "required" message. */
export const requiredMessageKey = (field: FieldErrorKey): string =>
  field === 'contactPhone' ? 'form.errors.phoneRequired' : `form.errors.${field}Required`;

/** `list` with `item` added, or null when it is blank, already there, or the list is full. */
export function withUniqueItem(list: string[] | undefined, item: string, cap: number): string[] | null {
  const trimmed = item.trim();
  const current = list || [];
  if (!trimmed || current.length >= cap || current.includes(trimmed)) return null;
  return [...current, trimmed];
}

/** Payment methods with `method` switched on or off (at most 10 on). */
export function toggledPaymentMethods(current: PaymentMethod[] | undefined, method: PaymentMethod): PaymentMethod[] | null {
  const list = current || [];
  if (list.includes(method)) return list.filter(m => m !== method);
  if (list.length >= LIST_LIMITS.paymentMethods) return null;
  return [...list, method];
}

/** The social links that are filled. */
const filledSocial = (social: CreateBusinessListingData['socialMedia']) => ({
  ...(social?.facebook && { facebook: social.facebook }),
  ...(social?.instagram && { instagram: social.instagram }),
  ...(social?.linkedin && { linkedin: social.linkedin }),
  ...(social?.tiktok && { tiktok: social.tiktok }),
});

/** The POST body for a new listing: only the fields that are filled, trimmed. */
export function buildCreatePayload(values: ListingFormValues): CreateBusinessListingData {
  const { formData, listingType, contactPhone, whatsappPhone, viberPhone, lat, lng } = values;
  const data: CreateBusinessListingData = {
    listingType,
    name: formData.name.trim(),
    category: formData.category,
    contactPhone,
    city: formData.city.trim(),
    country: formData.country.trim(),
  };
  if (formData.category === 'other' && formData.customCategory?.trim()) data.customCategory = formData.customCategory.trim();
  if (formData.description?.trim()) data.description = formData.description.trim();
  if (formData.services && formData.services.length > 0) data.services = formData.services;
  if (formData.contactEmail?.trim()) data.contactEmail = formData.contactEmail.trim();
  if (formData.website?.trim()) data.website = formData.website.trim();
  if (formData.address?.trim()) data.address = formData.address.trim();
  if (hasPin(lat, lng)) {
    data.latitude = lat;
    data.longitude = lng;
  }
  if (whatsappPhone) data.whatsapp = whatsappPhone;
  if (viberPhone) data.viber = viberPhone;
  if (formData.languages && formData.languages.length > 0) data.languages = formData.languages;
  if (formData.yearEstablished) data.yearEstablished = formData.yearEstablished;
  if (formData.licenseNumber?.trim()) data.licenseNumber = formData.licenseNumber.trim();
  if (formData.serviceAreas && formData.serviceAreas.length > 0) data.serviceAreas = formData.serviceAreas;
  if (formData.priceRange) data.priceRange = formData.priceRange;
  if (formData.paymentMethods && formData.paymentMethods.length > 0) data.paymentMethods = formData.paymentMethods;
  const social = formData.socialMedia;
  if (social?.facebook || social?.instagram || social?.linkedin || social?.tiktok) data.socialMedia = filledSocial(social);
  if (hasHours(formData.businessHours)) data.businessHours = formData.businessHours;
  return data;
}

export type ListingUpdatePayload = Partial<CreateBusinessListingData & { isActive: boolean }>;

/** The PUT body for a published listing: every field, cleared ones empty so the server removes them. */
export function buildUpdatePayload(values: ListingEditValues): ListingUpdatePayload {
  const { formData, listingType, contactPhone, whatsappPhone, viberPhone, lat, lng, isActive } = values;
  const data: ListingUpdatePayload = {
    listingType,
    name: formData.name.trim(),
    category: formData.category,
    contactPhone,
    city: formData.city.trim(),
    country: formData.country.trim(),
    isActive,
  };
  data.customCategory = formData.category === 'other' && formData.customCategory?.trim() ? formData.customCategory.trim() : '';
  data.description = formData.description?.trim() || '';
  data.services = formData.services && formData.services.length > 0 ? formData.services : [];
  data.contactEmail = formData.contactEmail?.trim() || '';
  data.website = formData.website?.trim() || '';
  data.address = formData.address?.trim() || '';
  if (hasPin(lat, lng)) {
    data.latitude = lat;
    data.longitude = lng;
  }
  data.whatsapp = whatsappPhone || '';
  data.viber = viberPhone || '';
  data.languages = formData.languages && formData.languages.length > 0 ? formData.languages : [];
  data.yearEstablished = formData.yearEstablished || undefined;
  data.licenseNumber = formData.licenseNumber?.trim() || '';
  data.serviceAreas = formData.serviceAreas && formData.serviceAreas.length > 0 ? formData.serviceAreas : [];
  data.priceRange = formData.priceRange || undefined;
  data.paymentMethods = formData.paymentMethods && formData.paymentMethods.length > 0 ? formData.paymentMethods : [];
  data.socialMedia = filledSocial(formData.socialMedia);
  data.businessHours = hasHours(formData.businessHours) ? formData.businessHours : {};
  return data;
}
