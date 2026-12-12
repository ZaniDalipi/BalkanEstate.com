import React from 'react';
import { useTranslation } from 'react-i18next';
import { countOnFloor, type Spots } from '@/src/features/seller/domain/photoPlacer';
import { PLACER_NS } from './placerStyles';

interface FloorTabsProps {
    floors: { url: string; label: string }[];
    spots: Spots;
    floor: number;
    onFloor: (index: number) => void;
}

/** One tab per floor with its camera count; shown only for more than one floor. */
const FloorTabs: React.FC<FloorTabsProps> = ({ floors, spots, floor, onFloor }) => {
    const { t } = useTranslation(PLACER_NS);
    if (floors.length <= 1) return null;
    return (
        <nav className="flex-shrink-0 flex gap-2 px-3 sm:px-5 py-2 border-b border-white/10 overflow-x-auto [scrollbar-width:none]" aria-label={t('seller:createListing.floors.switch', 'Floors')}>
            {floors.map((f, i) => (
                <button
                    key={f.url}
                    type="button"
                    onClick={() => onFloor(i)}
                    aria-pressed={i === floor}
                    className={`flex-shrink-0 inline-flex items-center gap-2 h-8 px-3 rounded-full text-sm transition-colors ${i === floor ? 'bg-white text-neutral-900 font-semibold' : 'bg-white/10 text-white/80 hover:bg-white/15'}`}
                >
                    {f.label}
                    <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] leading-5 tabular-nums ${i === floor ? 'bg-blue-600 text-white' : 'bg-white/15'}`}>{countOnFloor(spots, i)}</span>
                </button>
            ))}
        </nav>
    );
};

export default FloorTabs;
