import React from 'react';
import { cn } from '@/src/shared/utils/cn';

/* ------------------------------------------------------------------ */
/*  AuroraLayer                                                        */
/*  Animated aurora borealis background using CSS gradients + filter.   */
/*                                                                     */
/*  No `invert` and no `mix-blend-difference`: the aurora gradient is   */
/*  blue/indigo/violet, and inverting it turns those hues gold — which  */
/*  is what WebKit showed, because `html.is-webkit` (index.css) forces  */
/*  this pseudo-element to `mix-blend-mode: normal`, so nothing was     */
/*  left to cancel the inversion. Painting the gradient as authored     */
/*  keeps it blue on every engine.                                     */
/* ------------------------------------------------------------------ */
export const AuroraLayer: React.FC = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    <div
      className={cn(
        `[--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)]
        [--aurora:repeating-linear-gradient(100deg,var(--blue-500)_10%,var(--indigo-300)_15%,var(--blue-300)_20%,var(--violet-200)_25%,var(--blue-400)_30%)]
        [background-image:var(--white-gradient),var(--aurora)]
        [background-size:300%,_200%]
        [background-position:50%_50%,50%_50%]
        filter blur-[10px]
        after:content-[""] after:absolute after:inset-0
        after:[background-image:var(--white-gradient),var(--aurora)]
        after:[background-size:200%,_100%]
        after:animate-aurora after:[background-attachment:fixed]
        pointer-events-none
        absolute -inset-[10px] opacity-50 will-change-transform`,
        `[mask-image:radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]`
      )}
    />
  </div>
);
