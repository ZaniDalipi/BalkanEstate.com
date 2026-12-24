import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';

interface Props { property: Property; isForRent: boolean; isSold: boolean; isRented: boolean }

/** Luxury crown, featured star, market chip, and the sold/rented status. */
const CardBadges: React.FC<Props> = (props) => {
    const { property, isForRent, isSold, isRented } = props;
    const { t } = useTranslation(['villas', 'property']);
    return (
        <>
        <div className="flex flex-col gap-1.5">
            {/* Crown badge — signature tier, colour matches the map pin (gold = rent, emerald = sale) */}
            <div
                className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-[3px] rounded-full text-[10px] font-bold tracking-wider shadow-lg"
                style={isForRent
                    ? { background: 'linear-gradient(135deg, #FFF0A0 0%, #FFA500 45%, #E8850A 100%)', color: '#3D1F00', boxShadow: '0 2px 12px rgba(255,165,0,0.35)' }
                    : { background: 'linear-gradient(135deg, #D7F5E8 0%, #34D399 55%, #047857 100%)', color: '#04301F', boxShadow: '0 2px 12px rgba(16,185,129,0.35)' }}
            >
                <img
                    src={isForRent ? '/icons/luxury_crown_villa_rent_gold.svg' : '/icons/luxury_crown_villa_sale_green.svg'}
                    alt="" aria-hidden="true" width={18} height={18} loading="lazy"
                    className="flex-shrink-0"
                />
                {t('villas:badges.signature', 'LUXURY VILLA')}
            </div>
            {/* Star badge — featured / actively promoted listings */}
            {property.isPromoted && (
                <div className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-[3px] rounded-full text-[10px] font-bold shadow w-fit bg-black/45 backdrop-blur-sm text-white border border-white/15">
                    <img
                        src={isForRent ? '/icons/luxury_star_villa_rent_gold.svg' : '/icons/luxury_star_villa_sale_green.svg'}
                        alt="" aria-hidden="true" width={16} height={16} loading="lazy"
                        className="flex-shrink-0"
                    />
                    {t('villas:badges.featured', 'Featured')}
                </div>
            )}
            {/* Market chip — colour matches the map pin (gold = rent, emerald = sale) */}
            <div
                className="inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[10px] font-bold shadow w-fit"
                style={isForRent
                    ? { background: 'linear-gradient(135deg,#FFE9A3,#E8B820)', color: '#2C1A00' }
                    : { background: 'linear-gradient(135deg,#34D399,#059669)', color: '#FFFFFF' }}
            >
                {isForRent ? t('villas:filters.forRent', 'For Rent') : t('villas:filters.forSale', 'For Sale')}
            </div>
            {isSold && (
                <div className="inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[10px] font-bold bg-red-500/85 backdrop-blur-sm text-white shadow">
                    <span className="w-1.5 h-1.5 bg-white rounded-full  inline-block" /> {t('property:sold', 'Sold')}
                </div>
            )}
            {isRented && (
                <div className="inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[10px] font-bold bg-orange-500/85 backdrop-blur-sm text-white shadow">
                    <span className="w-1.5 h-1.5 bg-white rounded-full inline-block" /> {t('property:rented', 'Rented')}
                </div>
            )}
        </div>
        </>
    );
};

export default CardBadges;
