import React from 'react';
import { LogoIcon } from '@/src/shared/icons';

interface BrandWordmarkProps {
  /** Classes for the wrapper, e.g. the text size. */
  className?: string;
  /** Classes for the house mark. */
  iconClassName?: string;
}

/** The BalkanEstateAI logo: the house mark and "Balkan Estate AI", as in the sidebar. */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({ className = 'text-sm', iconClassName = 'w-6 h-6' }) => (
  <span className={`inline-flex items-center gap-2 font-bold text-neutral-800 ${className}`}>
    <LogoIcon className={`${iconClassName} text-primary flex-shrink-0`} aria-hidden="true" />
    <span className="whitespace-nowrap">
      Balkan<span className="text-primary">Estate</span><sup className="text-primary font-bold ml-0.5 text-[0.6em]">AI</sup>
    </span>
  </span>
);
