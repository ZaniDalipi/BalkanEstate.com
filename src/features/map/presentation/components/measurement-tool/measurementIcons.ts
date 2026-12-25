import L from 'leaflet';

// Custom marker icon for measurement points
export const measurementIcon = L.divIcon({
  className: 'measurement-point-marker',
  html: `<div style="
    width: 12px;
    height: 12px;
    background: #0252CD;
    border: 2px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

// First point marker - larger and green to indicate "click to close"
export const firstPointIcon = L.divIcon({
  className: 'measurement-first-point-marker',
  html: `<div style="
    width: 16px;
    height: 16px;
    background: #10B981;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
  "></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

// First point marker when cursor is near - pulsing effect
export const firstPointActiveIcon = L.divIcon({
  className: 'measurement-first-point-active',
  html: `<div style="
    width: 20px;
    height: 20px;
    background: #10B981;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.4), 0 2px 6px rgba(0,0,0,0.4);
    animation: pulse 1s ease-in-out infinite;
  "></div>
  <style>
    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.1); }
    }
  </style>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});
