import React from 'react';
import { Gavel } from 'lucide-react';

/** A house whose front door stands open: reads as "come in", unlike a bare door. */
const OpenHouseGlyph: React.FC<{ className: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M2.5 10.5 12 3l9.5 7.5" />
    <path d="M4.5 9v11.5h15V9" />
    {/* the doorway, lit from inside, and the door swung open on its hinge */}
    <path d="M11 20.5V14h4.5v6.5" fill="currentColor" fillOpacity={0.2} />
    <path d="M11 14 8 15.5v5l3 0z" />
  </svg>
);

/** Open house: a house with its door open. Auction: a gavel. Decorative. */
const EventIcon: React.FC<{ kind: 'openHouse' | 'auction'; className?: string }> = ({ kind, className = 'h-3.5 w-3.5' }) =>
  kind === 'openHouse'
    ? <OpenHouseGlyph className={className} />
    : <Gavel aria-hidden="true" className={className} strokeWidth={2.2} />;

export default EventIcon;
