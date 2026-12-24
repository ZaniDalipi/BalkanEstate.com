import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { VIEW_TYPE } from '../../../domain/villaCard';

interface Props {
    property: Property;
    isForRent: boolean;
    isFavorited: boolean;
    onFav: (e: React.MouseEvent) => void;
    stopKeys: (e: React.KeyboardEvent) => void;
}

/** The view badge (beachfront gets the branded palm) and the favourite heart. */
const CardViewAndFavourite: React.FC<Props> = (props) => {
    const { property, isForRent, isFavorited, onFav, stopKeys } = props;
    const { t } = useTranslation(['villas', 'common']);
    const viewType = property.viewType ? VIEW_TYPE[property.viewType] : null;
    return (
        <>
        <div className="flex items-center gap-1.5">
            {property.viewType === 'sea' ? (
                /* Palm badge — beachfront villas get the branded icon instead of the emoji chip */
                <span className="inline-flex items-center gap-1 pl-1 pr-2 py-[3px] rounded-full text-[10px] font-semibold text-white/90 bg-black/35 backdrop-blur-sm border border-white/10">
                    <img
                        src={isForRent ? '/icons/luxury_palm_villa_rent_gold.svg' : '/icons/luxury_palm_villa_sale_green.svg'}
                        alt="" aria-hidden="true" width={15} height={15} loading="lazy"
                        className="flex-shrink-0"
                    />
                    {t('villas:badges.beachfront', 'Beachfront')}
                </span>
            ) : viewType && (
                <span className="inline-flex items-center gap-1 pl-1 pr-2 py-[3px] rounded-full text-[10px] font-semibold text-white/90 bg-black/35 backdrop-blur-sm border border-white/10">
                    <SoftIcon name={viewType.icon} className="w-4 h-4 flex-shrink-0" />{t(viewType.key, viewType.fallback)}
                </span>
            )}
            <button
                type="button"
                onClick={onFav}
                onKeyDown={stopKeys}
                aria-label={isFavorited
                    ? t('common:removeFromFavorites', 'Remove from favourites')
                    : t('common:addToFavorites', 'Add to favourites')}
                aria-pressed={isFavorited}
                className={`villa-fav-btn w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-full transition-all duration-200 shadow-lg focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none active:scale-90 ${
                    isFavorited
                        ? 'bg-red-500 text-white  '
                        : 'bg-black/30 backdrop-blur-sm text-white border border-white/20 hover:border-white/40'
                }`}
            >
                <svg className="h-4 w-4" fill={isFavorited ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isFavorited ? 0 : 1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
            </button>
        </div>
        </>
    );
};

export default CardViewAndFavourite;
