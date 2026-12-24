/**
 * What happens elsewhere when a listing is published or its price changes.
 *
 * Saved-search alerts read the listing search, so listings cannot import them
 * back: the composition root (app/composition/composeModules.ts) connects the
 * two instead. Without it (a test that mounts one router) nothing is notified.
 */
export interface ListingObservers {
  listingPublished: (propertyId: string) => Promise<void>;
  priceChanged: (propertyId: string, newPrice: number, previousPrice: number) => Promise<void>;
}

const nobody: ListingObservers = {
  listingPublished: async () => undefined,
  priceChanged: async () => undefined,
};

let observers = nobody;

export const setListingObservers = (next: ListingObservers): void => {
  observers = next;
};

export const notifyListingPublished: ListingObservers['listingPublished'] = id => observers.listingPublished(id);
export const notifyPriceChanged: ListingObservers['priceChanged'] = (id, price, before) =>
  observers.priceChanged(id, price, before);
