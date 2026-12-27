import React, { useState } from 'react';
import { useReopenPhoto } from '@/src/features/property-details/hooks/useReopenPhoto';
import { ResidencePhotoViewer } from './ResidencePhotoViewer';

interface ReopenedResidencePhotoProps {
  /** Every photo the page can open. */
  photos: string[];
  developmentId: string;
}

/**
 * Back from Google/Apple sign-in, opens the residence photo the user asked to
 * reimagine. Mounted once per page, since several places there open a viewer.
 */
export const ReopenedResidencePhoto: React.FC<ReopenedResidencePhotoProps> = ({ photos, developmentId }) => {
  const [index, setIndex] = useState<number | null>(null);
  useReopenPhoto(photos, setIndex);
  return index === null ? null : (
    <ResidencePhotoViewer photos={photos} developmentId={developmentId} start={index} onClose={() => setIndex(null)} />
  );
};
