import { useState } from 'react';

/** Which full-screen viewer the apartment details have open: its photos (from a given one) or its floor plan. */
export type UnitViewer = { kind: 'photos'; index: number } | { kind: 'plan' };

/**
 * The apartment details' one viewer, shared by the photos and the floor plan
 * card; tells the drawer while it is open so Esc and focus go to the viewer.
 */
export function useUnitViewer(onModalChange: (open: boolean) => void) {
  const [viewer, setViewer] = useState<UnitViewer | null>(null);
  return {
    viewer,
    open: (v: UnitViewer) => {
      setViewer(v);
      onModalChange(true);
    },
    close: () => {
      setViewer(null);
      onModalChange(false);
    },
  };
}
