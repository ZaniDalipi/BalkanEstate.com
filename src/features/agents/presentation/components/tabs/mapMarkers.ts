import L from 'leaflet';

const SHADOW = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png';

/** A coloured map pin (the marker set the profile has always used). */
export const colouredPin = (colour: 'red' | 'orange' | 'green' | 'blue') => L.icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${colour}.png`,
  shadowUrl: SHADOW,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export const GOOGLE_TILES = {
  attribution: '&copy; Google Maps',
  url: 'https://mt1.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}',
  maxZoom: 22,
};
