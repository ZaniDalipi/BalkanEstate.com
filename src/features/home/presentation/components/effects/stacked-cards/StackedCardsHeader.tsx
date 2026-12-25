import React from 'react';
import { useTranslation } from 'react-i18next';

/** The section header: title, subtitle and View all. */
export const StackedCardsHeader: React.FC<{ title: string; subtitle: string; onViewAll?: () => void }> = ({ title, subtitle, onViewAll }) => {
    const { t } = useTranslation(['home']);
    return (
        <div style={{
            maxWidth: '72rem',
            margin: '0 auto',
            padding: '3rem 1rem 0',
        }}>
            <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: '0.75rem 1rem',
                padding: '1.25rem 1.5rem',
                borderRadius: '20px',
                background: 'rgba(255,255,255,0.97)',
                border: '1px solid rgba(255,255,255,0.6)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.9)',
                position: 'relative',
                overflow: 'hidden',
            }}>
                {/* Glass shine */}
                <div style={{
                    position: 'absolute', top: 0, left: '5%', right: '5%', height: '1px',
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95) 30%, rgba(255,255,255,0.95) 70%, transparent)',
                    pointerEvents: 'none',
                }} />
                <div style={{ flex: '1 1 14rem', minWidth: 0 }}>
                    <h2 style={{
                        fontSize: 'clamp(1.25rem, 3vw, 1.5rem)',
                        fontWeight: 700,
                        color: '#0f172a'
                    }}>
                        {title}
                    </h2>
                    <p style={{
                        fontSize: '0.875rem',
                        color: '#64748b',
                        marginTop: '0.25rem'
                    }}>
                        {subtitle}
                    </p>
                </div>
                {onViewAll && (
                    <button
                        onClick={onViewAll}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.375rem',
                            maxWidth: '100%',
                            textAlign: 'left',
                            minHeight: '44px',
                            padding: '0.5rem 1rem',
                            borderRadius: '12px',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            color: '#475569',
                            background: 'rgba(248,250,252,0.8)',
                            backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(226,232,240,0.6)',
                            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.color = '#0f172a'; e.currentTarget.style.background = 'rgba(248,250,252,1)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.color = '#475569'; e.currentTarget.style.background = 'rgba(248,250,252,0.8)'; }}
                    >
                        {t('featured.viewAll')} →
                    </button>
                )}
            </div>
        </div>
    );
};
