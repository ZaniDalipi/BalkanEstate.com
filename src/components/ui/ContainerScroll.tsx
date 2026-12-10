import React, { useState, useEffect } from 'react';
import { StillTablet } from './container-scroll/StillTablet';
import { CssScrollingTablet, supportsScrollTimeline } from './container-scroll/CssScrollingTablet';
import { JsScrollingTablet } from './container-scroll/JsScrollingTablet';

/** Phones and touch screens; follows a media query, not every resize event. */
const STILL_QUERY = '(max-width: 768px), (pointer: coarse)';
const useStillTablet = (): boolean => {
  const [small, setSmall] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(STILL_QUERY).matches === true);
  useEffect(() => {
    const mq = window.matchMedia(STILL_QUERY);
    const update = () => setSmall(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return small;
};

type Props = { titleComponent: React.ReactNode; children: React.ReactNode };
const ScrollingTablet: React.FC<Props> = (props) => {
  const [cssDriven] = useState(supportsScrollTimeline);
  return cssDriven ? <CssScrollingTablet {...props} /> : <JsScrollingTablet {...props} />;
};

/**
 * The showcase tablet: moving with the scroll and the mouse on a desktop
 * (run by the browser where it can, by script elsewhere), still on phones and
 * touch screens.
 */
export const ContainerScroll: React.FC<Props> = (props) =>
  useStillTablet() ? <StillTablet {...props} /> : <ScrollingTablet {...props} />;

export default ContainerScroll;

