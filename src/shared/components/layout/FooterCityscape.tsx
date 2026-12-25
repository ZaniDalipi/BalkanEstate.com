import React from 'react';
import { usePauseWhenOffscreen } from '../../hooks/usePauseWhenOffscreen';
import { CityscapeStars } from './cityscape/CityscapeStars';
import { FlagCarousel } from './cityscape/FlagCarousel';
import { LandmarkBuildings } from './cityscape/LandmarkBuildings';
import { WalkingPeople } from './cityscape/WalkingPeople';
import { CityscapeStyles } from './cityscape/CityscapeStyles';

const FooterCityscape: React.FC = () => {
    const { ref, offscreen } = usePauseWhenOffscreen<HTMLDivElement>();
    return (
        <div
            ref={ref}
            className={`relative w-full h-[100px] @xl:h-[120px] @3xl:h-[140px] overflow-hidden${offscreen ? ' decorative-offscreen' : ''}`}>
            {/* Gradient sky */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-indigo-950 to-transparent" />

            {/* Animated stars */}
            <CityscapeStars />

            {/* Floating flags carousel */}
            <FlagCarousel />

            {/* Landmark Buildings - Balkan inspired */}
            <LandmarkBuildings />

            {/* Walking People with flags */}
            <WalkingPeople />

            {/* Ground with gradient */}
            <div className="absolute bottom-0 left-0 right-0 h-3 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800">
                <div className="absolute top-1/2 left-0 right-0 h-px bg-yellow-400/30" />
            </div>

            {/* Styles */}
            <CityscapeStyles />
        </div>
    );
};

export default FooterCityscape;
