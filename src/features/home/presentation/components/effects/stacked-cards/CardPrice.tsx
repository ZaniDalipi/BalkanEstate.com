import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyCardData } from './stackedCardTypes';
import { formatCardPrice } from '../../../../domain/stackedCard';

/** The price over the photo: by negotiation, or the price with a struck-out original and per month. */
export const CardPrice: React.FC<{ property: PropertyCardData }> = ({ property }) => {
    const { t } = useTranslation(['home']);
    return (
        <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            right: '16px',
            lineHeight: 1.15,
            overflowWrap: 'anywhere',
            zIndex: 3
        }}>
            {property.isNegotiable || !property.price ? (
                <span style={{
                    fontSize: 'clamp(1.25rem, 6vw, 1.6rem)',
                    fontWeight: 800,
                    color: '#fff',
                    textShadow: '0 2px 12px rgba(0,0,0,0.4)',
                    letterSpacing: '-0.02em'
                }}>
                    {t('featured.byNegotiation', 'By Negotiation')}
                </span>
            ) : (
                <>
                    {property.hasDiscount && property.originalPrice && (
                        <span style={{
                            fontSize: '0.8rem',
                            color: 'rgba(255,255,255,0.7)',
                            textDecoration: 'line-through',
                            display: 'block',
                            marginBottom: '2px'
                        }}>
                            {formatCardPrice(property.originalPrice, property.currency)}
                        </span>
                    )}
                    <span style={{
                        fontSize: 'clamp(1.25rem, 6vw, 1.6rem)',
                        fontWeight: 800,
                        color: '#fff',
                        textShadow: '0 2px 12px rgba(0,0,0,0.4)',
                        letterSpacing: '-0.02em'
                    }}>
                        {formatCardPrice(property.price, property.currency)}
                    </span>
                    {property.listingType === 'rent' && (
                        <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>{t('featured.perMonth')}</span>
                    )}
                </>
            )}
        </div>
    );
};
