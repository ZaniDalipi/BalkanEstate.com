import React from 'react';

/** Same geometry as the real gallery, so the section does not jump height when the panels arrive. */
export const GallerySkeleton: React.FC = () => (
    <div className="mx-auto flex h-[460px] w-full max-w-6xl flex-col gap-2 md:h-[560px] md:flex-row md:gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
            <div
                key={index}
                className={`animate-pulse rounded-2xl bg-slate-100 ${index === 0 ? 'flex-[4]' : 'flex-[1]'}`}
            />
        ))}
    </div>
);
