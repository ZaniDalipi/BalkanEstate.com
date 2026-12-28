import React from 'react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import type { Property } from '@/types';

interface Props { listing: Property; isChosen: boolean; /** Enough others are chosen. */ isOff: boolean; onToggle: () => void }

const KeepListingRow: React.FC<Props> = ({ listing, isChosen, isOff, onToggle }) => (
  <li>
    <label className={`flex min-h-[64px] items-center gap-3 rounded-xl border p-2 transition-colors ${isChosen ? 'border-primary bg-primary/5' : 'border-neutral-200 bg-white'} ${isOff ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-primary/50'}`}>
      <input type="checkbox" checked={isChosen} disabled={isOff} onChange={onToggle} className="h-5 w-5 flex-shrink-0 accent-primary" />
      {listing.imageUrl && <img src={optimizeImageUrl(listing.imageUrl, { width: 160 })} alt="" loading="lazy" className="h-12 w-16 flex-shrink-0 rounded-lg object-cover" />}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-neutral-900">{listing.title || listing.address}</span>
        <span className="block truncate text-xs text-neutral-500">{listing.address}{listing.city ? `, ${listing.city}` : ''}</span>
      </span>
    </label>
  </li>
);

export default KeepListingRow;
