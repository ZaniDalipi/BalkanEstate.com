import React from 'react';
import { cn } from '@/src/shared/utils/cn';
import { TEXT_SHADOW } from './galleryStyles';

/** A collapsed panel's name: upright text on a phone, vertical on wider screens. */
export function PanelCollapsedLabel({ title, isActive }: { title: string; isActive: boolean }) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                'absolute inset-x-0 bottom-4 flex justify-center transition-opacity duration-500 md:bottom-6 motion-reduce:transition-none',
                isActive ? 'opacity-0' : 'opacity-100 delay-300',
            )}
        >
            <span className={cn(
                'hidden whitespace-nowrap text-xl font-bold uppercase tracking-wide text-white [writing-mode:vertical-rl] md:block',
                TEXT_SHADOW,
            )}>
                {title}
            </span>
            <span className={cn(
                'block whitespace-nowrap text-xs font-bold uppercase tracking-wide text-white md:hidden',
                TEXT_SHADOW,
            )}>
                {title}
            </span>
        </div>
    );
}
