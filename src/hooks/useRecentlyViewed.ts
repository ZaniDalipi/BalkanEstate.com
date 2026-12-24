import { useState, useEffect, useCallback } from 'react';
import { Property } from '@/src/shared/types/models';
import { hasSellerName } from '@/src/shared/utils/seller';
import { copyTypeAttributes } from '@/shared/property/typeAttributes';
import { resolveTotalArea } from '@/shared/property/area';

const STORAGE_KEY = 'balkan_recently_viewed';
const MAX_ITEMS = 10;

/**
 * Minimal shape stored in localStorage to keep size small.
 *
 * The type-dependent attributes are carried wholesale rather than named one
 * by one: listing them by hand meant this snapshot knew about bedrooms and
 * living rooms but had never heard of offices, open-plan area or how a garage
 * is arranged. The carousel then showed a shop it had the numbers for as
 * "0 Office / study · 0 Open-plan area", because those numbers were never
 * written down. `Partial<Property>` covers them; `copyTypeAttributes` fills
 * them in from the same table everything else reads.
 */
interface StoredProperty extends Partial<Property> {
  id: string;
  title?: string;
  price: number;
  imageUrl: string;
  city: string;
  country: string;
  sqft: number;
  address: string;
  propertyType: Property['propertyType'];
  listingType: Property['listingType'];
  currency?: string;
  isPromoted?: boolean;
  promotionTier?: Property['promotionTier'];
  hasDiscount?: boolean;
  originalPrice?: number;
  images?: Property['images'];
  seller: Property['seller'];
  /** Kept so the card can seed the seller's generated avatar with the same id
      every other surface uses — a name-seeded face would be a different person. */
  sellerId?: string;
  status: Property['status'];
  lat: number;
  lng: number;
  description: string;
  yearBuilt: number;
  // Kept so the carousel's card shows the same under-construction badge the
  // search results did — a listing that changes state between rails reads as
  // two different products.
  constructionStatus?: Property['constructionStatus'];
  expectedCompletionYear?: number | null;
  viewedAt: number;
}

/**
 * An entry is only usable if it has an id — everything else the card can fall
 * back on, but an id-less entry renders the "invalid property" skeleton forever
 * and can never be de-duplicated. Anything that is not a well-formed array of
 * objects is treated as corrupt storage and dropped.
 */
function isUsableEntry(entry: unknown): entry is StoredProperty {
  return (
    !!entry &&
    typeof entry === 'object' &&
    typeof (entry as StoredProperty).id === 'string' &&
    (entry as StoredProperty).id.length > 0
  );
}

function readStorage(): StoredProperty[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Re-resolve the size on the way out. This snapshot outlives the listing
    // it was taken from — it sits in localStorage until the browser is
    // cleared — so an entry captured when a villa's stored total said 500
    // would keep saying 500 long after the listing itself reads 1500. The
    // breakdown travels in the snapshot, so the size can simply be worked out
    // again rather than trusted.
    return parsed
      .filter(isUsableEntry)
      .map((entry: StoredProperty) => ({ ...entry, sqft: resolveTotalArea(entry) }))
      .slice(0, MAX_ITEMS);
  } catch {
    // Corrupt or unreadable (private mode, quota, hand-edited JSON) — start clean.
    return [];
  }
}

function writeStorage(items: StoredProperty[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // quota exceeded — clear oldest entries and retry
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 5)));
    } catch {
      // give up silently
    }
  }
}

/**
 * Track and retrieve recently viewed properties via localStorage.
 *
 * - `trackView(property)` — call when a property detail page mounts
 * - `recentlyViewed`      — the list (most-recent first, max 10)
 */
export function useRecentlyViewed() {
  const [recentlyViewed, setRecentlyViewed] = useState<StoredProperty[]>(() => readStorage());

  // Sync across tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setRecentlyViewed(readStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const trackView = useCallback((property: Property) => {
    if (!property?.id) return;

    setRecentlyViewed((prev) => {
      // Remove duplicate if already viewed, but keep it around to merge from
      const previousEntry = prev.find((p) => p.id === property.id);
      const filtered = prev.filter((p) => p.id !== property.id);

      const entry: StoredProperty = {
        id: property.id,
        title: property.title,
        price: property.price,
        imageUrl: property.imageUrl,
        city: property.city,
        country: property.country,
        // Room counts, open-plan area, parking and floors — whatever this
        // listing's type carries, without this snapshot having to know.
        ...copyTypeAttributes(property as unknown as Record<string, unknown>),
        sqft: resolveTotalArea(property as unknown as Record<string, unknown>),
        address: property.address,
        propertyType: property.propertyType,
        listingType: property.listingType,
        currency: property.currency,
        isPromoted: property.isPromoted,
        promotionTier: property.promotionTier,
        hasDiscount: property.hasDiscount,
        originalPrice: property.originalPrice,
        images: property.images,
        seller: property.seller,
        // Fall back to the previous snapshot's id: a thin re-track must not
        // drop it, or the generated avatar changes face after a refresh.
        sellerId: property.sellerId || previousEntry?.sellerId,
        status: property.status,
        lat: property.lat,
        lng: property.lng,
        description: property.description,
        yearBuilt: property.yearBuilt,
        constructionStatus: property.constructionStatus,
        expectedCompletionYear: property.expectedCompletionYear,
        viewedAt: Date.now(),
      };

      // A detail page renders from cached data first and only then swaps in the
      // fetched record, so `trackView` can legitimately fire twice for the same
      // listing — once thin, once complete. Never let the thinner snapshot win:
      // keep whichever seller actually carries a name, so the carousel doesn't
      // regress to a bare "Private Seller" badge after a refresh.
      if (previousEntry && hasSellerName(previousEntry.seller) && !hasSellerName(entry.seller)) {
        entry.seller = previousEntry.seller;
      }

      const next = [entry, ...filtered].slice(0, MAX_ITEMS);
      writeStorage(next);
      return next;
    });
  }, []);

  // Cast to Property[] since StoredProperty is a superset of what components need
  return {
    recentlyViewed: recentlyViewed as unknown as Property[],
    trackView,
  };
}
