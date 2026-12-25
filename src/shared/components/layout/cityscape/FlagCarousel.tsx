import React from 'react';

// Balkan country flags for the animation
const balkanFlags = [
    { code: 'AL', flag: '🇦🇱', name: 'Albania' },
    { code: 'BA', flag: '🇧🇦', name: 'Bosnia' },
    { code: 'BG', flag: '🇧🇬', name: 'Bulgaria' },
    { code: 'HR', flag: '🇭🇷', name: 'Croatia' },
    { code: 'GR', flag: '🇬🇷', name: 'Greece' },
    { code: 'XK', flag: '🇽🇰', name: 'Kosovo' },
    { code: 'ME', flag: '🇲🇪', name: 'Montenegro' },
    { code: 'MK', flag: '🇲🇰', name: 'N. Macedonia' },
    { code: 'RO', flag: '🇷🇴', name: 'Romania' },
    { code: 'RS', flag: '🇷🇸', name: 'Serbia' },
];

/** Floating flags carousel: the Balkan flags, three times over, scrolling past. */
export const FlagCarousel: React.FC = () => (
    <div className="absolute top-2 left-0 right-0 overflow-hidden h-10">
        <div className="flags-scroll flex gap-8 items-center">
            {[...balkanFlags, ...balkanFlags, ...balkanFlags].map((country, i) => (
                <div
                    key={`flag-${i}`}
                    className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20 hover:bg-white/20 transition-colors flex-shrink-0"
                >
                    <span className="text-lg">{country.flag}</span>
                    <span className="text-[10px] font-medium text-white/80 hidden @xl:inline">{country.code}</span>
                </div>
            ))}
        </div>
    </div>
);
