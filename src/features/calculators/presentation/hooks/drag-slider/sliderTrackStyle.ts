import type React from 'react';

/** The track's own style: the gesture belongs to the slider, never to the page. */
export const sliderTrackStyle = (disabled: boolean): React.CSSProperties => ({
  // The gesture belongs to the slider: never let it scroll the page.
  touchAction: 'none' as const,
  // Suppress the iOS tap highlight / long-press callout on the track.
  WebkitTapHighlightColor: 'transparent',
  WebkitTouchCallout: 'none' as const,
  WebkitUserSelect: 'none' as const,
  userSelect: 'none' as const,
  cursor: disabled ? 'default' : 'pointer',
});
