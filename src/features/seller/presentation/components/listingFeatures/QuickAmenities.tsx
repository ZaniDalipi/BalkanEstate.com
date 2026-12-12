import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { QUICK_AMENITIES, hasAmenity } from '@/src/features/seller/domain/propertyFeatures';
import { FEATURES_NS } from './featuresProps';

interface QuickAmenitiesProps {
    amenities: string[] | undefined;
    onToggle: (tag: string) => void;
}

/** Quick-pick premium amenities — one tap adds the matching tag. */
const QuickAmenities: React.FC<QuickAmenitiesProps> = ({ amenities, onToggle }) => {
    const { t } = useTranslation(FEATURES_NS);
    return (
        <>
            <p className="text-xs font-medium text-gray-500 mt-3 mb-1.5">{t('seller:createListing.quickAmenities.label', 'Popular amenities')}</p>
            <div className="flex flex-wrap gap-2">
                {QUICK_AMENITIES.map(({ tag, labelKey, fallback, icon }) => {
                    const active = hasAmenity(amenities, tag);
                    return (
                        <button
                            key={tag}
                            type="button"
                            onClick={() => onToggle(tag)}
                            aria-pressed={active}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium border transition-all ${
                                active
                                    ? 'bg-primary/10 text-primary border-primary/40'
                                    : 'bg-black/[0.03] text-gray-600 border-black/[0.07] hover:border-primary/30'
                            }`}
                        >
                            <SoftIcon name={icon} className="w-5 h-5" />
                            {t(labelKey, fallback)}
                        </button>
                    );
                })}
            </div>
        </>
    );
};

export default QuickAmenities;
