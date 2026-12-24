import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { cardAmenityChips } from '../../../domain/villaCard';

/** Amenity chips (at most five) that slide up on hover. */
const CardAmenityChips: React.FC<{ property: Property }> = (props) => {
    const { t } = useTranslation(['villas']);
    const chips = cardAmenityChips(props.property).map(chip => ({ icon: chip.icon, label: t(chip.key, chip.fallback) }));
    return (
        <>
        {/* Amenity chips — slide up from below on hover */}
        {chips.length > 0 && (
            <div className="absolute z-20 flex flex-wrap gap-1 px-3.5" style={{ bottom: '78px' }}>
                {chips.map((chip, ci) => (
                    <span key={chip.label}
                        className="luxury-chip inline-flex items-center gap-1 bg-black/55 backdrop-blur-sm text-white text-[10px] font-semibold pl-1 pr-2 py-[3px] rounded-full border border-white/12"
                        style={{ transitionDelay: `${ci * 35}ms` }}
                    >
                        <SoftIcon name={chip.icon} className="w-4 h-4 flex-shrink-0" />{chip.label}
                    </span>
                ))}
            </div>
        )}
        </>
    );
};

export default CardAmenityChips;
