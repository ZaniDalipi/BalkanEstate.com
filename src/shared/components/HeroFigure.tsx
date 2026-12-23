import React from 'react';

/** A figure in a directory's hero, or a placeholder until it is known: never a zero that is not one. */
const HeroFigure: React.FC<{ value?: number }> = ({ value }) =>
  value === undefined ? (
    <span
      aria-hidden="true"
      className="inline-block h-[0.8em] w-14 rounded animate-shimmer motion-reduce:animate-none opacity-30"
    />
  ) : (
    <>{value.toLocaleString()}</>
  );

export default HeroFigure;
