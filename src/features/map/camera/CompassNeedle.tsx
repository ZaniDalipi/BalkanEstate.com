import React from 'react';

/** A compass needle whose red end points north on the map as it is turned now. */
const CompassNeedle: React.FC<{ heading: number; className?: string }> = ({ heading, className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" className={className} style={{ transform: `rotate(${-heading}deg)` }} aria-hidden="true">
    <path d="M12 2.5 15.5 12h-7z" className="fill-red-500" />
    <path d="M12 21.5 8.5 12h7z" className="fill-neutral-400" />
  </svg>
);

export default CompassNeedle;
