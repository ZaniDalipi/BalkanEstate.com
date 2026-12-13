import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

/**
 * Open house: the home with its door open. Auction: a gavel. Both from the
 * soft 3D icon set (scripts/illustrations/soft.mjs). Decorative.
 */
const EventIcon: React.FC<{ kind: 'openHouse' | 'auction'; className?: string }> = ({ kind, className = 'h-4 w-4' }) => (
  <SoftIcon name={kind === 'openHouse' ? 'openHouse' : 'gavel'} className={`shrink-0 ${className}`} />
);

export default EventIcon;
