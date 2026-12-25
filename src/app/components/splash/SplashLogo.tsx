import React from 'react';

/* ------------------------------------------------------------------ */
/*  Logo                                                               */
/* ------------------------------------------------------------------ */
export const SplashLogo: React.FC<{ className?: string }> = ({ className }) => (
  <img
    src="/icons/logo-3d-256.webp"
    alt="BalkanEstate"
    className={className}
    draggable={false}
  />
);
