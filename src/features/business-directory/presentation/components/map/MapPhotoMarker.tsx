import React from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayViewF, OverlayView } from '@react-google-maps/api';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { categoryLabel } from '../categoryStyle';
import type { GeocodedListing, LatLng } from '../../../domain/mapCoords';

interface MapPhotoMarkerProps {
  listing: GeocodedListing;
  position: LatLng;
  selected: boolean;
  onSelect: (listing: GeocodedListing) => void;
}

/** A listing on the map: its round logo, with its name and category shown on hover or when selected. */
const MapPhotoMarker: React.FC<MapPhotoMarkerProps> = ({ listing, position, selected, onSelect }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <OverlayViewF position={position} mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}>
      <div
        className="relative cursor-pointer group flex flex-col items-center"
        style={{ transform: 'translate(-50%, -100%)' }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(listing);
        }}
      >
        {/* Hover/selected tooltip card */}
        <div className={`
          mb-2 px-3 py-2 rounded-xl shadow-xl text-center whitespace-nowrap
          transition-all duration-200 pointer-events-none
          ${selected
            ? 'opacity-100 scale-100 bg-neutral-900 text-white'
            : 'opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 bg-neutral-900 text-white'
          }
        `}>
          <p className="text-sm font-bold leading-tight">{listing.name}</p>
          <p className="text-xs text-neutral-400 mt-0.5">{categoryLabel(listing, t)}</p>
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-3 h-3 rotate-45 bg-neutral-900" />
        </div>

        {/* Circular avatar */}
        <div className={`
          relative w-14 h-14 rounded-full border-[3px] shadow-lg
          transition-all duration-200 group-hover:scale-110 group-hover:shadow-xl
          ${selected ? 'border-primary scale-110 shadow-xl shadow-primary/30' : 'border-white'}
        `}>
          <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-primary to-blue-600">
            {listing.logoUrl ? (
              <img
                src={optimizeImageUrl(listing.logoUrl, { width: 128 }) || listing.logoUrl}
                alt={listing.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">{listing.name.charAt(0)}</span>
              </div>
            )}
          </div>
          {listing.isVerified && (
            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white" />
          )}
        </div>
      </div>
    </OverlayViewF>
  );
};

export default MapPhotoMarker;
