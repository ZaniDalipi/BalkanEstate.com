import type { AdBannerAdmin, AdPage, AdPlacement } from '@/src/shared/types/adBanner.types';

/** Placement options with human labels for the admin form. */
export const PLACEMENT_OPTIONS: { id: AdPlacement; label: string }[] = [
  { id: 'sticky-bottom', label: 'Sticky Bottom Bar' },
  { id: 'sticky-top', label: 'Sticky Top Bar' },
  { id: 'header', label: 'Header' },
  { id: 'in-content', label: 'In Content' },
  { id: 'sidebar', label: 'Sidebar' },
  { id: 'footer', label: 'Footer' },
];

/** Page (targeting) options with human labels. */
export const PAGE_OPTIONS: { id: AdPage; label: string }[] = [
  { id: 'all', label: 'All Pages' },
  { id: 'home', label: 'Home' },
  { id: 'search', label: 'Search Results' },
  { id: 'rentals', label: 'Rentals' },
  { id: 'villas', label: 'Luxury Villas' },
  { id: 'property-details', label: 'Property Details' },
  { id: 'agents', label: 'Agents' },
  { id: 'agencies', label: 'Agencies' },
  { id: 'business-directory', label: 'Business Directory' },
  { id: 'blog', label: 'Blog' },
  { id: 'guides', label: 'Guides' },
];

export interface AdBannerFormData {
  title: string;
  advertiserName: string;
  advertiserContact: string;
  imageUrl: string;
  imagePublicId: string;
  linkUrl: string;
  placement: AdPlacement;
  page: AdPage;
  category: string;
  price: string;
  currency: string;
  isActive: boolean;
  isSticky: boolean;
  startDate: string;
  endDate: string;
  order: number;
}

/** The form for a new banner, placed at `order`. */
export const emptyAdBannerForm = (order = 0): AdBannerFormData => ({
  title: '',
  advertiserName: '',
  advertiserContact: '',
  imageUrl: '',
  imagePublicId: '',
  linkUrl: '',
  placement: 'sticky-bottom',
  page: 'all',
  category: '',
  price: '',
  currency: 'EUR',
  isActive: true,
  isSticky: true,
  startDate: '',
  endDate: '',
  order,
});

const toDateInput = (iso?: string): string => (iso ? iso.slice(0, 10) : '');

/** Prepend https:// when the admin typed a bare domain (e.g. "example.com"). */
export const normalizeUrl = (raw: string): string => {
  const value = (raw || '').trim();
  if (!value) return value;
  if (/^https?:\/\//i.test(value)) return value;
  // Strip an accidental leading "//" then add the scheme.
  return `https://${value.replace(/^\/+/, '')}`;
};

/** The form for an existing banner. */
export const adBannerFormFrom = (item: AdBannerAdmin): AdBannerFormData => ({
  title: item.title,
  advertiserName: item.advertiserName,
  advertiserContact: item.advertiserContact || '',
  imageUrl: item.imageUrl,
  imagePublicId: item.imagePublicId || '',
  linkUrl: item.linkUrl,
  placement: item.placement,
  page: item.page,
  category: item.category || '',
  price: item.price != null ? String(item.price) : '',
  currency: item.currency || 'EUR',
  isActive: item.isActive,
  isSticky: item.isSticky,
  startDate: toDateInput(item.startDate),
  endDate: toDateInput(item.endDate),
  order: item.order,
});

/** Why the form cannot be saved yet, or null. */
export const adBannerFormProblem = (f: AdBannerFormData): string | null =>
  !f.title || !f.advertiserName || !f.imageUrl || !f.linkUrl ? 'Title, advertiser, image and link are required' : null;

/** The save body: empty optional fields left out, https:// added to a bare link. */
export const adBannerPayload = (f: AdBannerFormData) => ({
  title: f.title,
  advertiserName: f.advertiserName,
  advertiserContact: f.advertiserContact || undefined,
  imageUrl: f.imageUrl,
  imagePublicId: f.imagePublicId || undefined,
  linkUrl: normalizeUrl(f.linkUrl),
  placement: f.placement,
  page: f.page,
  category: f.category || undefined,
  price: f.price !== '' ? Number(f.price) : undefined,
  currency: f.currency || 'EUR',
  isActive: f.isActive,
  isSticky: f.isSticky,
  startDate: f.startDate || undefined,
  endDate: f.endDate || undefined,
  order: f.order,
});
