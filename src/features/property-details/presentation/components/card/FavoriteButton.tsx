import React from 'react';
import { useTranslation } from 'react-i18next';

interface FavoriteButtonProps {
  isFavorited: boolean;
  onClick: (e: React.MouseEvent) => void;
}

/** The card's frosted-glass save button. */
const FavoriteButton: React.FC<FavoriteButtonProps> = ({ isFavorited, onClick }) => {
  const { t } = useTranslation('property');
  return (
    <button
      onClick={onClick}
      className={`w-8 h-8 flex items-center justify-center rounded-full transition-[background-color,transform] duration-200 touch-manipulation focus:outline-none active:scale-90 ${
        isFavorited ? 'bg-red-500 text-white' : 'bg-black/20 backdrop-blur-md text-white border border-white/20'
      }`}
      aria-label={isFavorited ? t('property:actions.removeFromFavorites', 'Remove from favorites') : t('property:actions.addToFavorites', 'Add to favorites')}
      aria-pressed={isFavorited}
    >
      <svg xmlns="http://www.w3.org/2000/svg" className={`h-[18px] w-[18px] ${isFavorited ? 'fill-current' : ''}`} fill={isFavorited ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isFavorited ? 0 : 1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    </button>
  );
};

export default FavoriteButton;
