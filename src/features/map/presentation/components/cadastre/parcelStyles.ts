import type L from 'leaflet';

/** A parcel as drawn when the WFS answers. */
export const PARCEL_LAYER_STYLE: L.PathOptions = {
  color: '#0252CD',
  weight: 2,
  opacity: 0.8,
  fillColor: '#0252CD',
  fillOpacity: 0.1,
};

/** A parcel that is not selected. */
export const PARCEL_STYLE: L.PathOptions = {
  color: '#0252CD',
  weight: 2,
  fillColor: '#0252CD',
  fillOpacity: 0.1,
};

/** The selected parcel. */
export const SELECTED_PARCEL_STYLE: L.PathOptions = {
  color: '#FF0000',
  weight: 3,
  fillColor: '#FF0000',
  fillOpacity: 0.3,
};

/** A parcel under the pointer, and again after it leaves. */
export const HOVER_PARCEL_STYLE: L.PathOptions = { weight: 3, fillOpacity: 0.2 };
export const UNHOVER_PARCEL_STYLE: L.PathOptions = { weight: 2, fillOpacity: 0.1 };
