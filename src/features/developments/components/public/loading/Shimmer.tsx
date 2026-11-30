import React from 'react';
import { cn } from '@/src/lib/utils';

/** A placeholder block with the app's shimmer (`animate-shimmer`); still with reduced motion. Size and shape come from `className`. */
export const Shimmer: React.FC<{ className?: string }> = ({ className }) => (
  <span
    aria-hidden="true"
    className={cn(
      'block animate-shimmer rounded-full bg-gradient-to-r from-slate-200/80 via-slate-100 to-slate-200/80 bg-[length:200%_100%] motion-reduce:animate-none',
      className
    )}
  />
);
