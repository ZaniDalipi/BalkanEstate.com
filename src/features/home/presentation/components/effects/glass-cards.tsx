import React from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_STACKED_CARDS, cardColor, stackBottomPadding } from '../../../domain/stackedCard';
import type { PropertyCardData } from './stacked-cards/stackedCardTypes';
import { useIsMobileWidth } from './stacked-cards/useIsMobileWidth';
import { StackedPropertyCard } from './stacked-cards/StackedPropertyCard';
import { StackedCardsHeader } from './stacked-cards/StackedCardsHeader';

interface StackedCardsProps {
    properties: PropertyCardData[];
    onPropertyClick: (property: PropertyCardData) => void;
    title?: string;
    subtitle?: string;
    onViewAll?: () => void;
}

export const StackedCards: React.FC<StackedCardsProps> = ({
    properties,
    onPropertyClick,
    title,
    subtitle,
    onViewAll
}) => {
    const { t } = useTranslation(['home']);
    const isMobile = useIsMobileWidth();
    const displayTitle = title ?? t('featured.title');
    const displaySubtitle = subtitle ?? t('featured.subtitle');

    if (properties.length === 0) return null;

    return (
        <section style={{ background: '#ffffff' }}>
            {/* Section Header — liquid glass */}
            <StackedCardsHeader title={displayTitle} subtitle={displaySubtitle} onViewAll={onViewAll} />

            {/* Stacked scroll cards — same animation for both mobile and desktop.
                Each card is nudged down by `index * 25px` inside its sticky slot,
                so the deepest one hangs that far past the last slot. The padding
                below gives it somewhere to land instead of running into the next
                section. */}
            <div
                style={{
                    width: '100%',
                    paddingBottom: `${stackBottomPadding(properties.length)}px`,
                }}
            >
                {properties.slice(0, MAX_STACKED_CARDS).map((property, index) => (
                    <StackedPropertyCard
                        key={property.id}
                        property={property}
                        index={index}
                        totalCards={Math.min(properties.length, MAX_STACKED_CARDS)}
                        color={cardColor(index)}
                        onClick={() => onPropertyClick(property)}
                        isMobile={isMobile}
                    />
                ))}
            </div>
        </section>
    );
};
