import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PropertyCardData } from './stackedCardTypes';
import { cardStats } from './statChips';

/** The stat pills. */
export const CardStats: React.FC<{ property: PropertyCardData }> = ({ property }) => {
    const { t } = useTranslation(['home']);
    return (
        <div style={{
            display: 'flex',
            gap: '0.6rem',
            marginBottom: '1.25rem',
            flexWrap: 'wrap'
        }}>
            {cardStats(property, t).map((stat) => (
                <div
                    key={stat.label}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.5rem 0.85rem',
                        borderRadius: '12px',
                        background: 'rgba(248, 250, 252, 0.95)',
                        border: '1px solid rgba(226, 232, 240, 0.6)',
                        transition: 'all 0.2s ease'
                    }}
                >
                    <SoftIcon name={stat.icon} className="w-5 h-5 flex-shrink-0" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>{stat.value}</span>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 500 }}>{stat.label}</span>
                </div>
            ))}
        </div>
    );
};
