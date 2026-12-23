import React from 'react';
import type { CityMarketData } from '@/src/shared/types';
import CityCardHeader from './city-card/CityCardHeader';
import CityCardFigures from './city-card/CityCardFigures';
import CityCardDetails from './city-card/CityCardDetails';

export interface CityMarketCardProps {
  city: CityMarketData;
  isSaved: boolean;
  /** Whether a follow can be attempted at all (signed in). */
  canSave: boolean;
  isSavePending: boolean;
  onToggleSave: (city: CityMarketData) => void;
  onOpen: (city: CityMarketData) => void;
  onViewListings: (event: React.MouseEvent, city: CityMarketData) => void;
}

/**
 * One city's market card. Its display state (which price series, how far the
 * photo fallback chain has got) belongs to the card, so two tabs can render
 * the same city without sharing per-card flags.
 */
const CityMarketCard: React.FC<CityMarketCardProps> = ({
  city, isSaved, canSave, isSavePending, onToggleSave, onOpen, onViewListings,
}) => (
  <div
    onClick={() => onOpen(city)}
    className="bg-white rounded-xl border border-neutral-200 overflow-hidden hover:shadow-lg hover:border-primary hover:scale-[1.02] transition-all duration-300 text-left group shadow-md cursor-pointer"
  >
    <CityCardHeader
      city={city}
      isSaved={isSaved}
      canSave={canSave}
      isSavePending={isSavePending}
      onToggleSave={() => onToggleSave(city)}
    />
    <div className="p-4">
      <CityCardFigures city={city} />
      <CityCardDetails city={city} onViewListings={onViewListings} />
    </div>
  </div>
);

export default CityMarketCard;
