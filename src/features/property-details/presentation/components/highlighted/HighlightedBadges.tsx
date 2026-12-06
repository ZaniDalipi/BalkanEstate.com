import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { tierIcon } from './tierStyles';

interface Props {
  tier: string;
  tierBadge: string;
  tierLabel: string;
  hasUrgentBadge?: boolean;
  isFavorited: boolean;
  onFavoriteClick: (e: React.MouseEvent) => void;
}

/** Over the photo: the promotion tier pill, the urgent pill and the heart. */
const HighlightedBadges: React.FC<Props> = ({ tier, tierBadge, tierLabel, hasUrgentBadge, isFavorited, onFavoriteClick }) => {
  const { t } = useTranslation(['property']);
  return (
    <>
      {/* Promotion Badge - compact iOS pill */}
      <div className={`absolute top-2.5 left-2.5 ${tierBadge} text-white text-[10px] font-semibold px-2 py-[3px] rounded-full flex items-center gap-1 z-10`}>
        <SoftIcon name={tierIcon(tier)} className="w-4 h-4" />
        {tierLabel}
      </div>

      {/* Urgent Badge - iOS compact */}
      {hasUrgentBadge && (
        <div className="absolute top-2.5 right-11 bg-red-500/90 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-[3px] rounded-full animate-pulse flex items-center gap-1 z-10">
          <SoftIcon name="flame" className="w-4 h-4" /> {t('property:status.urgent').toUpperCase()}
        </div>
      )}

      {/* iOS-style Favorite Button - frosted glass */}
      <button
        onClick={onFavoriteClick}
        className={`absolute top-2.5 right-2.5 w-8 h-8 flex items-center justify-center rounded-full transition-all duration-200 z-10 active:scale-90 ${
          isFavorited
            ? 'bg-red-500 text-white'
            : 'bg-black/20 backdrop-blur-md text-white border border-white/20'
        }`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-[18px] w-[18px] ${isFavorited ? 'fill-current' : ''}`} fill={isFavorited ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isFavorited ? 0 : 1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      </button>
    </>
  );
};

export default HighlightedBadges;
