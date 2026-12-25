import React, { createContext, memo, useContext, useEffect, useState } from 'react';
import { GlobalAnimationStyles } from './GlobalAnimationStyles';

interface AnimationContextType {
  reducedMotion: boolean;
  animationsEnabled: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;
}

const AnimationContext = createContext<AnimationContextType>({
  reducedMotion: false,
  animationsEnabled: true,
  setAnimationsEnabled: () => {},
});

export function useAnimationContext() {
  return useContext(AnimationContext);
}

/** Injects the global animation CSS and tells its tree whether the user prefers reduced motion. */
export const AnimationProvider = memo(function AnimationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return (
    <AnimationContext.Provider value={{ reducedMotion, animationsEnabled, setAnimationsEnabled }}>
      <GlobalAnimationStyles />
      {children}
    </AnimationContext.Provider>
  );
});
