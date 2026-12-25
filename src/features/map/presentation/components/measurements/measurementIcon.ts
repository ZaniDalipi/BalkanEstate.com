import L from 'leaflet';

// Custom marker icon for measurement center
export const createMeasurementIcon = (index: number, isSelected: boolean) => {
  return L.divIcon({
    className: 'measurement-marker',
    html: `
      <div style="
        width: ${isSelected ? '32px' : '24px'};
        height: ${isSelected ? '32px' : '24px'};
        display: flex;
        align-items: center;
        justify-content: center;
        background: ${isSelected ? '#10B981' : '#0252CD'};
        border-radius: 50%;
        color: white;
        font-size: ${isSelected ? '14px' : '11px'};
        font-weight: bold;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        border: 2px solid white;
        transition: all 0.2s;
      ">
        ${index + 1}
      </div>
    `,
    iconSize: [isSelected ? 32 : 24, isSelected ? 32 : 24],
    iconAnchor: [isSelected ? 16 : 12, isSelected ? 16 : 12],
  });
};
