import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { BuildingOfficeIcon } from '@/src/shared/icons';
import type { SavedAgency } from '../../../domain/savedAgency';

/** One saved agency: logo, name, place, featured badge, listing and agent counts. */
const SavedAgencyCard: React.FC<{ agency: SavedAgency; onOpen: (agency: SavedAgency) => void }> = ({ agency, onOpen }) => {
  const { t } = useTranslation(['property', 'saved']);
  return (
    <div
      onClick={() => onOpen(agency)}
      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer overflow-hidden border border-gray-100 group"
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-gray-100 bg-gray-50 flex items-center justify-center flex-shrink-0">
            {agency.logo ? (
              <img
                src={optimizeImageUrl(agency.logo, { width: 128 }) || agency.logo}
                alt={agency.name}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <BuildingOfficeIcon className="w-8 h-8 text-gray-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 text-lg truncate group-hover:text-blue-600 transition-colors">
              {agency.name}
            </h3>
            {agency.city && agency.country && (
              <p className="text-sm text-gray-500 truncate">{agency.city}, {agency.country}</p>
            )}
            {agency.isFeatured && (
              <span className="inline-block mt-1 px-2 py-0.5 bg-amber-50 text-amber-600 text-xs rounded-full font-medium">
                {t('saved:ui.savedHomesPage.featured', 'Featured')}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4 text-sm text-gray-600">
          <span>{agency.totalProperties || 0} {t('property:saved.agencies.listings', 'Listings')}</span>
          <span>{agency.totalAgents || 0} {t('property:saved.agencies.agents', 'Agents')}</span>
        </div>
      </div>
    </div>
  );
};

export default SavedAgencyCard;
