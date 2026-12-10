import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { scrollTimelineReachesScroller } from '@/src/shared/utils/scrollParent';
import { CssScrollingTablet, supportsScrollTimeline } from './container-scroll/CssScrollingTablet';
import { JsScrollingTablet } from './container-scroll/JsScrollingTablet';

/** Phone-sized screens; follows a media query, not every resize event. */
const SMALL_QUERY = '(max-width: 768px)';
const useSmallScreen = (): boolean => {
  const [small, setSmall] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(SMALL_QUERY).matches === true);
  useEffect(() => {
    const mq = window.matchMedia(SMALL_QUERY);
    const update = () => setSmall(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return small;
};

type Props = { titleComponent: React.ReactNode; children: React.ReactNode };
/** The browser runs the tilt when it can and the scroll reaches it; script runs it otherwise. */
const ScrollingTablet: React.FC<Props> = (props) => {
  const ref = useRef<HTMLDivElement>(null);
  const [cssDriven, setCssDriven] = useState(supportsScrollTimeline);
  // Before the first paint: a wrapper that is its own scroll box would freeze a CSS-run tilt.
  useLayoutEffect(() => {
    if (cssDriven && !scrollTimelineReachesScroller(ref.current)) setCssDriven(false);
  }, [cssDriven]);
  const small = useSmallScreen();
  return <div ref={ref}>{cssDriven ? <CssScrollingTablet {...props} /> : <JsScrollingTablet {...props} small={small} />}</div>;
};

/**
 * The showcase tablet: tilted back as it comes up and lying flat as you
 * scroll through it, on phones as on desktops (run by the browser where it
 * can, by script elsewhere), leaning toward a mouse where there is one.
 */
export const ContainerScroll: React.FC<Props> = (props) => <ScrollingTablet {...props} />;

export default ContainerScroll;
