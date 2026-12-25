import React from 'react';

/** The skyline animations: twinkling stars, scrolling flags, lit windows and walkers. */
export const CityscapeStyles: React.FC = () => (
    <style>{`
                @keyframes twinkle {
                    0%, 100% { opacity: 0.3; transform: scale(1); }
                    50% { opacity: 1; transform: scale(1.2); }
                }

                @keyframes float-sparkle {
                    0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.4; }
                    50% { transform: translateY(-10px) rotate(180deg); opacity: 0.8; }
                }

                @keyframes window-flicker {
                    0%, 100% { opacity: 0.3; }
                    50% { opacity: 1; }
                }

                @keyframes scroll-flags {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-33.333%); }
                }

                @keyframes walkRight {
                    0% { transform: translateX(-50px); }
                    100% { transform: translateX(calc(100vw + 50px)); }
                }

                @keyframes walkLeft {
                    0% { transform: translateX(calc(100vw + 50px)); }
                    100% { transform: translateX(-50px); }
                }

                @keyframes walkRightSlow {
                    0% { transform: translateX(-100px); }
                    100% { transform: translateX(calc(100vw + 100px)); }
                }

                @keyframes legWalk {
                    0%, 100% { transform: rotate(0deg); }
                    25% { transform: rotate(-20deg); }
                    75% { transform: rotate(20deg); }
                }

                .animate-twinkle {
                    animation: twinkle 3s ease-in-out infinite;
                }

                .animate-float-sparkle {
                    animation: float-sparkle 4s ease-in-out infinite;
                }

                .animate-window {
                    animation: window-flicker 4s ease-in-out infinite;
                }

                .flags-scroll {
                    animation: scroll-flags 30s linear infinite;
                    width: fit-content;
                }

                .flags-scroll:hover {
                    animation-play-state: paused;
                }

                .person-walking {
                    will-change: transform;
                }

                .person-walk-right {
                    animation: walkRight 20s linear infinite;
                }

                .person-walk-left {
                    animation: walkLeft 25s linear infinite;
                }

                .person-walk-right-slow {
                    animation: walkRightSlow 35s linear infinite;
                }

                .person-svg {
                    filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.4));
                }

                .leg-left, .leg-right {
                    animation: legWalk 0.8s ease-in-out infinite;
                    transform-origin: 15px 24px;
                }

                .leg-right {
                    animation-delay: 0.4s;
                }

                .building-hover {
                    transition: transform 0.3s ease;
                }

                .building-hover:hover {
                    transform: translateY(-3px);
                }
            `}</style>
);
