/** How a listing is marked on an agency's map, by what became of it. Pure. */

interface ListingPin {
  iconUrl: string;
  /** The button in its popup. */
  button: string;
}

const icon = (colour: string) => `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${colour}.png`;

const ON_OFFER: ListingPin = { iconUrl: icon('green'), button: 'bg-emerald-600 hover:bg-emerald-700' };
const PINS: Partial<Record<string, ListingPin>> = {
  sold: { iconUrl: icon('red'), button: 'bg-red-600 hover:bg-red-700' },
  rented: { iconUrl: icon('orange'), button: 'bg-orange-600 hover:bg-orange-700' },
};

export const listingPin = (status: string | undefined): ListingPin => PINS[status ?? ''] ?? ON_OFFER;
