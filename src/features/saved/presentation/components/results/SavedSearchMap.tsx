import React, { useMemo, useState } from 'react';
import { LazyMap as MapComponent } from '@/src/features/map';
import { areaTarget, parseBounds } from '@/src/features/search';
import type { Property } from '@/src/shared/types/models';

const nothing = () => {};

/** The area a search was saved with, and the listings in it. Nothing for a search without one. */
const SavedSearchMap: React.FC<{ drawnBoundsJSON: string | null; listings: Property[] }> = ({ drawnBoundsJSON, listings }) => {
  const drawnBounds = useMemo(() => parseBounds(drawnBoundsJSON), [drawnBoundsJSON]);
  const [flyToTarget, setFlyToTarget] = useState(() => (drawnBounds ? areaTarget(drawnBoundsJSON) : null));
  if (!drawnBounds) return null;
  return (
    <div className="mb-4 h-[400px] overflow-hidden rounded-lg border border-neutral-300 shadow-sm">
      <MapComponent
        properties={listings}
        onMapMove={nothing}
        userLocation={null}
        onSaveSearch={nothing}
        isSaving={false}
        isAuthenticated={false}
        mapBounds={null}
        drawnBounds={drawnBounds}
        onDrawComplete={nothing}
        isDrawing={false}
        onDrawStart={nothing}
        flyToTarget={flyToTarget}
        onFlyComplete={() => setFlyToTarget(null)}
        onRecenter={nothing}
        isMobile={false}
        searchMode="manual"
        hideControls
      />
    </div>
  );
};

export default SavedSearchMap;
