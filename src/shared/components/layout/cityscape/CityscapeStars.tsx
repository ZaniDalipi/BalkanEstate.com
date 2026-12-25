import React from 'react';

/** Animated stars: thirty dots placed at random, a third of them blue. */
export const CityscapeStars: React.FC = () => (
    <div className="absolute inset-0">
        {[...Array(30)].map((_, i) => (
            <div
                key={`star-${i}`}
                className="absolute rounded-full animate-twinkle"
                style={{
                    width: `${Math.random() * 2 + 1}px`,
                    height: `${Math.random() * 2 + 1}px`,
                    backgroundColor: i % 3 === 0 ? '#60A5FA' : '#FFFFFF',
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 60}%`,
                    animationDelay: `${Math.random() * 4}s`,
                    animationDuration: `${2 + Math.random() * 3}s`,
                }}
            />
        ))}
    </div>
);
