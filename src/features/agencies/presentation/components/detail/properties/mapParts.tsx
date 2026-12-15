import React, { useEffect } from 'react';
import { TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';

/** Sizes the map once its card has laid out. */
export const MapInvalidator: React.FC = () => {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 100);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
};

/** Keeps the map centred on a position that changes (not on 0,0). */
export const MapCenterUpdater: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng && !(lat === 0 && lng === 0)) map.setView([lat, lng], map.getZoom());
  }, [map, lat, lng]);
  return null;
};

export const MapTiles: React.FC = () => (
  <TileLayer attribution="&copy; Google Maps" url="https://mt1.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}" maxZoom={22} />
);

/** A coloured pin. */
export const pinIcon = (color: 'red' | 'green' | 'blue') => L.icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
