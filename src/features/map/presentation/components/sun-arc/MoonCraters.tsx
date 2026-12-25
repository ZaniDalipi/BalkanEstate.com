import React, { memo } from 'react';

/**
 * Moon craters - static component
 */
export const MoonCraters = memo(() => (
  <>
    <div className="absolute rounded-full opacity-25" style={{ width: '7px', height: '7px', background: '#94A3B8', top: '6px', left: '6px' }} />
    <div className="absolute rounded-full opacity-20" style={{ width: '5px', height: '5px', background: '#94A3B8', top: '16px', left: '14px' }} />
    <div className="absolute rounded-full opacity-15" style={{ width: '4px', height: '4px', background: '#94A3B8', top: '10px', left: '20px' }} />
  </>
));
MoonCraters.displayName = 'MoonCraters';
