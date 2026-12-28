import React from 'react';

/** A placeholder in the shape of what is loading. */
const Shimmer: React.FC<{ className: string }> = ({ className }) => (
  <span aria-hidden="true" className={`block rounded animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%] ${className}`} />
);

export default Shimmer;
