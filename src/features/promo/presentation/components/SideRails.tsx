import React, { useLayoutEffect, useRef, useState } from 'react';
import AdSlot from './slot/Slot';
import { useAdPreview } from '../hooks/usePreview';
import type { AdPage } from '../../domain/promoTypes';
import { DEFAULT_CONTENT_WIDTH, MIN_RAIL_SECTION_HEIGHT, RAIL_GAP, pickRail, type RailUnit } from '../../domain/sideRails';

interface SideRailAdsProps {
  page: AdPage;
  /** Content max-width (px) the rails must clear on each side. */
  contentMaxWidth?: number;
  children: React.ReactNode;
}

/**
 * Wraps a section and floats a vertical ad in each side margin.
 *
 * Rails only appear when the section is wide enough to fit one beside the
 * centred content without overlapping, and tall enough to contain it —
 * otherwise they're hidden entirely. Left rail shows sidebar banner [0], right
 * rail shows [1], so each side is independently controllable from the admin
 * (by order within the placement).
 */
const SideRailAds: React.FC<SideRailAdsProps> = ({ page, contentMaxWidth = DEFAULT_CONTENT_WIDTH, children }) => {
  const [rail, setRail] = useState<RailUnit | null>(null);
  const [isTallEnough, setIsTallEnough] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const preview = useAdPreview();

  // Both checks measure this wrapper, not the window.
  //
  // Width, because the viewport is not what the rails have to fit into: the
  // desktop icon rail takes ~80px off the left, so at 1920px there is only
  // ~1840px of content area. Sizing against innerWidth showed the rails at
  // exactly the width where they no longer fit, and they clipped the section
  // by ~40px a side. The wrapper knows the real number.
  //
  // Height, because a lazy section starts empty and grows once its data lands.
  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    // In preview mode the gap is dropped so the admin can see the rails
    // without an ultra-wide monitor.
    const gap = preview.active ? 0 : RAIL_GAP;

    const measure = () => {
      setRail(pickRail(el.offsetWidth, contentMaxWidth, gap));
      setIsTallEnough(el.offsetHeight >= MIN_RAIL_SECTION_HEIGHT);
    };
    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [contentMaxWidth, preview.active]);

  // Both must hold: a rail unit that fits beside the content, and a section
  // tall enough to hold it inside its own box.
  const showRails = rail !== null && isTallEnough;

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      {showRails && (
        <>
          <AdSlot
            page={page}
            placement="sidebar"
            index={0}
            format={rail.format}
            style={{
              position: 'absolute',
              // Centred against the section. Pinned near the top it sat level
              // with the heading while the content below it did not, which
              // read as a lopsided column rather than a matched pair.
              top: '50%',
              transform: 'translateY(-50%)',
              left: RAIL_GAP,
              width: rail.width,
              zIndex: 1,
            }}
          />
          <AdSlot
            page={page}
            placement="sidebar"
            index={1}
            format={rail.format}
            style={{
              position: 'absolute',
              top: '50%',
              transform: 'translateY(-50%)',
              right: RAIL_GAP,
              width: rail.width,
              zIndex: 1,
            }}
          />
        </>
      )}
      {children}
    </div>
  );
};

export default SideRailAds;
