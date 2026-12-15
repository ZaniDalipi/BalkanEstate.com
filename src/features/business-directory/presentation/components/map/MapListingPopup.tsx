import React from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayViewF, OverlayView } from '@react-google-maps/api';
import { motion, AnimatePresence } from 'framer-motion';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { PhoneIcon, XMarkIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { categoryLabel } from '../categoryStyle';
import { directionsUrl, type GeocodedListing, type LatLng } from '../../../domain/mapCoords';
import MapPopupServices from './MapPopupServices';

interface MapListingPopupProps {
  listing: GeocodedListing;
  position: LatLng;
  onClose: () => void;
  onOpen: (listing: GeocodedListing) => void;
}

const stop = (e: React.MouseEvent) => e.stopPropagation();

/** The card above the selected marker: name, place, services, and the details, directions and call actions. */
const MapListingPopup: React.FC<MapListingPopupProps> = ({ listing, position, onClose, onOpen }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <OverlayViewF position={position} mapPaneName={OverlayView.FLOAT_PANE}>
      <div style={{ transform: 'translate(-50%, calc(-100% - 55px))' }}>
        <AnimatePresence>
          <motion.div
            className="bg-white rounded-xl shadow-2xl border border-neutral-200 w-72 overflow-hidden"
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            <div className="p-3 pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center">
                    {listing.logoUrl ? (
                      <img src={optimizeImageUrl(listing.logoUrl, { width: 128 }) || listing.logoUrl} alt={listing.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-bold text-sm">{listing.name.charAt(0)}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-neutral-900 truncate flex items-center gap-1">
                      {listing.name}
                      {listing.isVerified && <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" />}
                    </h3>
                    <p className="text-xs text-neutral-500 flex items-center gap-1">
                      <SoftIcon name={listing.listingType === 'individual' ? 'user' : 'store'} className="w-4 h-4 flex-shrink-0" />
                      {categoryLabel(listing, t)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onClose(); }}
                  className="p-1 hover:bg-neutral-100 rounded-lg transition-colors flex-shrink-0"
                >
                  <XMarkIcon className="w-4 h-4 text-neutral-400" />
                </button>
              </div>
            </div>

            <div className="px-3 pb-2">
              <div className="flex items-center gap-1.5 text-xs text-neutral-600">
                <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">
                  {listing.address && `${listing.address}, `}
                  {listing.city}, {listing.country}
                </span>
              </div>
            </div>

            <MapPopupServices services={listing.services} />

            <div className="p-3 pt-1 flex gap-2">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onOpen(listing); }}
                className="flex-1 py-2 bg-gradient-to-r from-primary to-blue-600 text-white text-xs font-bold rounded-lg hover:shadow-md transition-shadow"
              >
                {t('map.viewDetails', 'View Details')}
              </button>
              <a
                href={directionsUrl(listing)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={stop}
                className="flex items-center justify-center gap-1 px-3 py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z" />
                </svg>
                {t('map.directions', 'Directions')}
              </a>
            </div>

            {listing.contactPhone && (
              <a
                href={`tel:${listing.contactPhone}`}
                onClick={stop}
                className="flex items-center justify-center gap-2 py-2.5 bg-neutral-50 border-t border-neutral-100 text-neutral-600 hover:text-primary hover:bg-primary/5 transition-colors text-xs font-medium"
              >
                <PhoneIcon className="w-3.5 h-3.5" />
                {listing.contactPhone}
              </a>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </OverlayViewF>
  );
};

export default MapListingPopup;
