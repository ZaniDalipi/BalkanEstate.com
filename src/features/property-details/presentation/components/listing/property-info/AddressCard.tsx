import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { openSearch } from '@/src/features/search';
import { directionsApps, hasMapCoords, mapsDestination, searchCountryKey } from '../../../../domain/directions';
import { DirectionsMenu } from './DirectionsMenu';

/** The address (a Google Maps link), the city and country (each opens the search there), and directions. */
export const AddressCard: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property', 'agents']);
  const destination = mapsDestination(property);
  const apps = directionsApps(destination, hasMapCoords(property.lat, property.lng));

  const searchIn = (e: React.MouseEvent, type: 'city' | 'country') => {
    e.preventDefault();
    e.stopPropagation();
    openSearch({ query: type === 'city' ? property.city : '', country: searchCountryKey(property.country) });
  };

  return (
    <div className="mt-4 p-4 rounded-2xl bg-primary/[0.08] border border-primary/20 hover:border-primary/30 transition-colors">
      <div className="flex items-start gap-3">
        <SoftIcon name="pin" className="flex-shrink-0 w-10 h-10" />

        <div className="flex-1 min-w-0">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${destination}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block font-semibold text-neutral-900 hover:text-primary transition-colors text-sm sm:text-base leading-snug"
            title={t('actions.openInMaps', 'Open in Google Maps')}
          >
            {property.address}
          </a>
          <div className="flex flex-wrap items-center gap-x-1.5 mt-1 text-xs sm:text-sm text-neutral-500">
            <button
              onClick={(e) => searchIn(e, 'city')}
              className="hover:text-primary transition-colors"
              title={`View all properties in ${property.city}`}
            >
              {property.city}
            </button>
            <span aria-hidden>·</span>
            <button
              onClick={(e) => searchIn(e, 'country')}
              className="hover:text-primary transition-colors"
              title={`View all properties in ${property.country}`}
            >
              {property.country}
            </button>
          </div>
        </div>

        <DirectionsMenu apps={apps} />
      </div>
    </div>
  );
};
