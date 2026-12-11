import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { getCityFallbackGradient, optimizeImageUrl } from '@/config/mediaConfig';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { priceTier } from '../../utils/neighbourhoodTiers';
import { TIER_CHIP, TIER_DEFAULTS } from './tierStyles';

interface Props {
  suburb: SuburbEntry;
  /** The neighbourhood's photo from its Wikipedia/Wikidata page, if it has one. */
  imageUrl: string | null;
}

const MEDALS: Record<number, SoftIconName> = { 1: 'medal1', 2: 'medal2', 3: 'medal3' };

/** Photo (or a colour of its own), name, rank and price band: the top of a neighbourhood card. */
const NeighbourhoodCardHeader: React.FC<Props> = ({ suburb, imageUrl }) => {
  const { t } = useTranslation();
  const [imageFailed, setImageFailed] = useState(false);
  const tier = priceTier(suburb.stats.priceVsCityAvg);
  const medal = MEDALS[suburb.rank];
  const showImage = imageUrl !== null && !imageFailed;

  return (
    <div className="relative h-36 overflow-hidden">
      {showImage ? (
        <img
          src={optimizeImageUrl(imageUrl, { width: 640 })}
          alt={t('exploreCities:ui.neighbourhoodFacts.photoOf', { name: suburb.name, defaultValue: 'Photo of {{name}}' })}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          onError={() => setImageFailed(true)}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="absolute inset-0" style={{ background: getCityFallbackGradient(suburb.name) }} />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/60" />

      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
            <span className="text-lg font-bold text-white truncate">{suburb.name}</span>
          </div>
          {suburb.nameLocal && suburb.nameLocal !== suburb.name && (
            <p className="text-xs text-white/80 ml-6 truncate">{suburb.nameLocal}</p>
          )}
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shadow-lg flex-shrink-0 ${TIER_CHIP[tier]}`}>
          {t(`exploreCities:ui.neighbourhoodCards.filters.${tier}`, TIER_DEFAULTS[tier])}
        </span>
      </div>

      <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2">
        <span className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2.5 py-1 text-xs font-medium text-white/90">
          {medal && <SoftIcon name={medal} className="w-4 h-4" />}#{suburb.rank}
        </span>
        <span className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2.5 py-1 text-xs font-medium text-white/90">
          <SoftIcon name="home" className="w-4 h-4" />
          {t('exploreCities:ui.neighbourhoodCards.card.listings', {
            count: suburb.stats.listingsCount, defaultValue: '{{count}} listings',
          })}
        </span>
      </div>
    </div>
  );
};

export default NeighbourhoodCardHeader;
