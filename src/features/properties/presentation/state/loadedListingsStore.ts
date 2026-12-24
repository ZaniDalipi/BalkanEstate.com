import { create } from 'zustand';
import type { Filters, Property } from '@/src/shared/types';
import { getProperties } from '../../data/propertyApi';
import {
  availableListing, renewedListing, rentedListing, replacedListing, soldListing, withListing, withoutListing,
} from '../../domain/loadedListings';

interface LoadedListingsState {
  /** The listings loaded for the whole app (the inbox suggestions, saved homes, an agent's page). */
  properties: Property[];
  isLoadingProperties: boolean;
  propertiesError: string | null;
}

const EMPTY: LoadedListingsState = { properties: [], isLoadingProperties: false, propertiesError: null };
const useLoadedListingsStore = create<LoadedListingsState>()(() => EMPTY);
const changeList = (fn: (list: Property[]) => Property[]) =>
  useLoadedListingsStore.setState((s) => ({ properties: fn(s.properties) }));

/** Every change to the loaded listings: plain, stable functions. */
export const listingActions = {
  add: (property: Property) => changeList((l) => withListing(l, property)),
  replace: (property: Property) => changeList((l) => replacedListing(l, property)),
  renew: (id: string) => changeList((l) => renewedListing(l, id, Date.now())),
  markSold: (id: string) => changeList((l) => soldListing(l, id)),
  markRented: (id: string, rentedAt?: number, rentedUntil?: number) => changeList((l) => rentedListing(l, id, rentedAt, rentedUntil)),
  markAvailable: (id: string) => changeList((l) => availableListing(l, id)),
  remove: (id: string) => changeList((l) => withoutListing(l, id)),
};

const messageOf = (e: unknown) => (e as { message?: string } | null | undefined)?.message;

/** Loads (or reloads) the app's listings: the same request as before (up to 3,000). */
export const loadListings = async (filters?: Filters): Promise<void> => {
  useLoadedListingsStore.setState({ isLoadingProperties: true, propertiesError: null });
  try {
    const properties = await getProperties(filters, { limit: 3000 });
    useLoadedListingsStore.setState({ isLoadingProperties: false, properties });
  } catch (e) {
    useLoadedListingsStore.setState({ isLoadingProperties: false, propertiesError: messageOf(e) || 'Failed to fetch properties.' });
  }
};

export const useLoadedListings = (): Property[] => useLoadedListingsStore((s) => s.properties);
export const useLoadingListings = (): boolean => useLoadedListingsStore((s) => s.isLoadingProperties);

/** The state now, outside React (tests). */
export const loadedListingsNow = (): LoadedListingsState => useLoadedListingsStore.getState();

/** Back to empty (tests). */
export const resetLoadedListings = (): void => useLoadedListingsStore.setState(EMPTY, true);
