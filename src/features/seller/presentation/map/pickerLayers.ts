/** The picker's map and tile layers, with the options that keep panning smooth. */
import L from 'leaflet';

const TILE_OPTIONS = {
    maxZoom: 19,
    minZoom: 6,
    keepBuffer: 2, // Keep extra tiles loaded for smoother experience
    updateWhenIdle: true, // Only load tiles when idle
    updateWhenZooming: false, // Don't load tiles during zoom
    updateInterval: 150, // Throttle tile loading
} satisfies L.TileLayerOptions;

export const createPickerMap = (container: HTMLElement, lat: number, lng: number, zoom: number): L.Map =>
    L.map(container, {
        minZoom: 6, // Allow zooming out to see entire region
        maxZoom: 19,
        zoomControl: true,
        preferCanvas: true, // Use canvas renderer for better performance
        // Tile options Leaflet also reads from the map:
        updateWhenIdle: true,
        updateWhenZooming: false,
        keepBuffer: 2,
    } as L.MapOptions).setView([lat, lng], zoom);

export const createStreetLayer = (): L.TileLayer =>
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        ...TILE_OPTIONS,
    });

export const createSatelliteLayer = (): L.TileLayer =>
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '© Esri, Maxar',
        ...TILE_OPTIONS,
    });
