import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatCityPlace } from '@/shared/geo';
import type { PropertyCardData } from './stackedCardTypes';
import { CardStats } from './CardStats';

/** Title, place, description, stats and View property. */
export const CardDetailsPanel: React.FC<{ property: PropertyCardData; isMobile: boolean }> = ({ property, isMobile }) => {
    const { t } = useTranslation(['home']);
    return (
        <div style={{
            width: isMobile ? '100%' : '55%',
            padding: isMobile ? '1.25rem 1rem 1.5rem' : '2rem 2.5rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            position: 'relative',
            zIndex: 6
        }}>
            {/* Title */}
            <h2 style={{
                fontSize: 'clamp(1.3rem, 2.5vw, 1.8rem)',
                fontWeight: 800,
                color: '#0f172a',
                marginBottom: '0.35rem',
                lineHeight: 1.25,
                letterSpacing: '-0.02em',
                overflowWrap: 'anywhere'
            }}>
                {property.title || property.address}
            </h2>

            {/* Location */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                marginBottom: '1rem'
            }}>
                <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
                <span style={{ fontSize: '0.875rem', color: '#64748b', minWidth: 0, overflowWrap: 'anywhere' }}>
                    {formatCityPlace(property.city, property.country).full}
                </span>
            </div>

            {/* Description excerpt */}
            {property.description && (
                <p style={{
                    fontSize: '0.82rem',
                    color: '#94a3b8',
                    lineHeight: 1.6,
                    marginBottom: '1.25rem',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                }}>
                    {property.description}
                </p>
            )}

            {/* Stats row — glass pill style */}
            <CardStats property={property} />

            {/* CTA button */}
            <button
                style={{
                    alignSelf: 'flex-start',
                    padding: '0.7rem 1.6rem',
                    borderRadius: '14px',
                    background: '#0252CD',
                    color: '#fff',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    boxShadow: '0 4px 14px rgba(2, 82, 205, 0.25)',
                    letterSpacing: '0.01em'
                }}
                onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(2, 82, 205, 0.35)';
                }}
                onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(2, 82, 205, 0.25)';
                }}
            >
                {t('featured.viewProperty')} →
            </button>
        </div>
    );
};
