import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon } from '@/src/shared/icons';
import type { Spots } from '@/src/features/seller/domain/photoPlacer';
import { useKeepSelectedVisible } from '../../hooks/photoPlacer/useKeepSelectedVisible';
import { PLACER_NS, photoSrc } from './placerStyles';

interface PhotoThumbListProps {
    photos: { url: string }[];
    spots: Spots;
    selected: number;
    onSelect: (index: number) => void;
}

/** All photos: a strip on phones, a grid on desktop. Placed ones show a check. */
const PhotoThumbList: React.FC<PhotoThumbListProps> = ({ photos, spots, selected, onSelect }) => {
    const { t } = useTranslation(PLACER_NS);
    const listRef = useRef<HTMLDivElement>(null);
    useKeepSelectedVisible(listRef, selected);
    return (
        <div
            ref={listRef}
            className="flex md:grid md:grid-cols-3 md:content-start gap-2 px-3 pb-3 md:px-4 md:pb-4 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto md:flex-1 min-h-0 overscroll-contain [scrollbar-width:thin]"
        >
            {photos.map((photo, i) => (
                <button
                    key={photo.url}
                    type="button"
                    onClick={() => onSelect(i)}
                    className={`relative flex-shrink-0 w-16 h-12 md:w-auto md:h-auto md:aspect-[4/3] rounded-md overflow-hidden ring-2 transition-all ${i === selected ? 'ring-blue-500' : 'ring-transparent opacity-70 hover:opacity-100'}`}
                    aria-label={t('seller:createListing.photoSpots.photoN', 'Photo {{n}}', { n: i + 1 })}
                    aria-current={i === selected}
                >
                    <img src={photoSrc(photo.url, 240)} alt="" className="w-full h-full object-cover" loading="lazy" draggable={false} />
                    <span className={`absolute bottom-1 left-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] leading-[18px] font-bold text-center flex items-center justify-center ${spots[i] ? 'bg-blue-600 text-white' : 'bg-black/70 text-white/80'}`}>
                        {spots[i] ? <CheckIcon className="w-3 h-3" /> : i + 1}
                    </span>
                </button>
            ))}
        </div>
    );
};

export default PhotoThumbList;
