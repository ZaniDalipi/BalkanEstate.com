import React from 'react';
import { useTranslation } from 'react-i18next';
import GlassIconButton from '../components/mobile-controls/GlassIconButton';
import CompassNeedle from './CompassNeedle';
import { useMapCompass } from './useMapCompass';

/**
 * The map is turned and tilted with the fingers. Only once it is turned or
 * tilted does this compass show, and a tap puts it back: north up, seen from above.
 */
const MapCompassButton: React.FC<{ map: google.maps.Map | null; isDrawing: boolean }> = ({ map, isDrawing }) => {
  const { t } = useTranslation('search');
  // Drawing needs a level map (areas follow north), so a move under way stops there.
  const camera = useMapCompass(isDrawing ? null : map);
  if (!camera.canMove || isDrawing || (camera.heading === 0 && camera.tilt === 0)) return null;
  return (
    <div className="thumb-glass relative rounded-2xl p-0.5">
      <GlassIconButton
        label={t('map.camera.reset', 'Straighten the map: north up, seen from above')}
        caption={t('map.camera.north', 'North')}
        onClick={camera.reset}
      >
        <CompassNeedle heading={camera.heading} />
      </GlassIconButton>
    </div>
  );
};

export default MapCompassButton;
