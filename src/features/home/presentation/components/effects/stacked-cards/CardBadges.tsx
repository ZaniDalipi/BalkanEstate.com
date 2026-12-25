import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyCardData } from './stackedCardTypes';
import { isNewListing } from '../../../../domain/stackedCard';

/** Sale or rent, promoted, and new this week. */
export const CardBadges: React.FC<{ property: PropertyCardData }> = ({ property }) => {
    const { t } = useTranslation(['home']);
    return (
        <div style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            right: '14px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            zIndex: 3
        }}>
            {property.listingType && (
                <span style={{
                    padding: '3px 10px',
                    borderRadius: '8px',
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    whiteSpace: 'nowrap',
                    background: property.listingType === 'rent'
                        ? 'rgba(14, 165, 233, 0.9)'
                        : 'rgba(2, 82, 205, 0.9)',
                    color: '#fff',
                    backdropFilter: 'none'
                }}>
                    {property.listingType === 'rent' ? t('featured.forRent') : t('featured.forSale')}
                </span>
            )}
            {property.isPromoted && property.promotionTier && property.promotionTier !== 'standard' && (
                <span style={{
                    padding: '3px 10px',
                    borderRadius: '8px',
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    whiteSpace: 'nowrap',
                    background: 'rgba(245, 158, 11, 0.9)',
                    color: '#fff',
                    backdropFilter: 'none'
                }}>
                    {t('common:ui.glass-cards.promoted', 'Promoted')}
                </span>
            )}
            {property.createdAt && isNewListing(property.createdAt) && (
                <span style={{
                    padding: '3px 10px',
                    borderRadius: '8px',
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    whiteSpace: 'nowrap',
                    background: 'rgba(16, 185, 129, 0.9)',
                    color: '#fff',
                    backdropFilter: 'none'
                }}>
                    {t('common:ui.glass-cards.new', 'New')}
                </span>
            )}
        </div>
    );
};
