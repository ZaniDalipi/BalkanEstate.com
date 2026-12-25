import React from 'react';

/** Walking people with flags. */
export const WalkingPeople: React.FC = () => (
    <div className="absolute bottom-2 left-0 w-full pointer-events-none" style={{ zIndex: 20 }}>
        {/* Person 1 */}
        <div className="person-walking person-walk-right absolute" style={{ bottom: '0' }}>
            <div className="relative">
                <svg width="16" height="22" viewBox="0 0 30 40" className="person-svg">
                    <circle cx="15" cy="8" r="4" fill="#FFF" />
                    <line x1="15" y1="12" x2="15" y2="24" stroke="#FFF" strokeWidth="3" strokeLinecap="round" />
                    <g className="person-legs">
                        <line x1="15" y1="24" x2="10" y2="36" stroke="#FFF" strokeWidth="3" strokeLinecap="round" className="leg-left" />
                        <line x1="15" y1="24" x2="20" y2="36" stroke="#FFF" strokeWidth="3" strokeLinecap="round" className="leg-right" />
                    </g>
                </svg>
                <span className="absolute -top-1 -right-2 text-[10px] " style={{ animationDuration: '2s' }}>🇦🇱</span>
            </div>
        </div>

        {/* Person 2 */}
        <div className="person-walking person-walk-left absolute" style={{ bottom: '0' }}>
            <div className="relative">
                <svg width="16" height="22" viewBox="0 0 30 40" className="person-svg">
                    <circle cx="15" cy="8" r="4" fill="#FFD700" />
                    <line x1="15" y1="12" x2="15" y2="24" stroke="#FFD700" strokeWidth="3" strokeLinecap="round" />
                    <g className="person-legs">
                        <line x1="15" y1="24" x2="10" y2="36" stroke="#FFD700" strokeWidth="3" strokeLinecap="round" className="leg-left" />
                        <line x1="15" y1="24" x2="20" y2="36" stroke="#FFD700" strokeWidth="3" strokeLinecap="round" className="leg-right" />
                    </g>
                </svg>
                <span className="absolute -top-1 -right-2 text-[10px] " style={{ animationDuration: '2.2s' }}>🇷🇸</span>
            </div>
        </div>

        {/* Person 3 */}
        <div className="person-walking person-walk-right-slow absolute" style={{ bottom: '0' }}>
            <div className="relative">
                <svg width="16" height="22" viewBox="0 0 30 40" className="person-svg">
                    <circle cx="15" cy="8" r="4" fill="#60A5FA" />
                    <line x1="15" y1="12" x2="15" y2="24" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
                    <g className="person-legs">
                        <line x1="15" y1="24" x2="10" y2="36" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" className="leg-left" />
                        <line x1="15" y1="24" x2="20" y2="36" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" className="leg-right" />
                    </g>
                </svg>
                <span className="absolute -top-1 -right-2 text-[10px] " style={{ animationDuration: '1.8s' }}>🇬🇷</span>
            </div>
        </div>
    </div>
);
