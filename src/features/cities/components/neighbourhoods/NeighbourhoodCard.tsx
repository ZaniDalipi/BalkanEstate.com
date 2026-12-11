import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { MapPinIcon } from '@/constants';
import NeighbourhoodCardHeader from './NeighbourhoodCardHeader';
import NeighbourhoodCardStats from './NeighbourhoodCardStats';

interface Props {
  suburb: SuburbEntry;
  imageUrl: string | null;
  /** Show this neighbourhood on the map with its full details. */
  onOpen: (suburb: SuburbEntry) => void;
  onViewListings: (suburb: SuburbEntry) => void;
}

/** One neighbourhood, laid out like a city card on the Explore Cities page. */
const NeighbourhoodCard: React.FC<Props> = ({ suburb, imageUrl, onOpen, onViewListings }) => {
  const { t } = useTranslation();
  return (
    <article aria-label={suburb.name} className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-md hover:shadow-2xl hover:border-primary transition-all duration-300 group flex flex-col">
      <button
        type="button"
        onClick={() => onOpen(suburb)}
        aria-label={t('exploreCities:ui.neighbourhoodCards.card.showOnMap', {
          name: suburb.name, defaultValue: 'Show {{name}} on the map',
        })}
        className="text-left flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset"
      >
        <NeighbourhoodCardHeader suburb={suburb} imageUrl={imageUrl} />
        <NeighbourhoodCardStats stats={suburb.stats} />
      </button>
      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={() => onViewListings(suburb)}
          className="w-full min-h-[44px] py-2.5 px-4 bg-primary text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-dark transition-colors shadow-md"
        >
          <MapPinIcon className="w-4 h-4" />
          {t('exploreCities:ui.neighbourhoodCards.card.viewListings', 'View listings')}
        </button>
      </div>
    </article>
  );
};

export default NeighbourhoodCard;
