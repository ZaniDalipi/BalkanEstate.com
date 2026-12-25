import React from 'react';
import { Legend } from '@/src/features/map/presentation/components/markers/MapPropertyMarker';
import { MobileLayerMenuList } from './MobileLayerMenuList';
import { MobileLayersFab } from './MobileLayersFab';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<
  MapFilterControlsProps,
  | 'isLegendOpen'
  | 'setIsLegendOpen'
  | 'showCadastre'
  | 'setShowCadastre'
  | 'showLandmarks'
  | 'setShowLandmarks'
  | 'show3DBuildings'
  | 'setShow3DBuildings'
  | 'showMeasurement'
  | 'setShowMeasurement'
  | 'isLayerMenuOpen'
  | 'setIsLayerMenuOpen'
>;

/** The phone layers button with its menu and the legend popup. */
export const MobileLayerMenu: React.FC<Props> = (props) => {
  const { isLegendOpen, showMeasurement, isLayerMenuOpen } = props;
  return (
    <div className={`absolute bottom-20 left-3 z-[1003] pointer-events-none md:hidden ${showMeasurement ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      {/* Glass pill dropdown - matching List button style */}
      {isLayerMenuOpen && (
        <div className="absolute bottom-full left-0 mb-3 pointer-events-auto animate-fade-in">
          <MobileLayerMenuList {...props} />
        </div>
      )}

      {/* FAB Button - liquid glass effect */}
      <MobileLayersFab {...props} />

      {/* Legend popup - positioned closer to FAB */}
      {isLegendOpen && !isLayerMenuOpen && (
        <div className="absolute bottom-14 left-0 pointer-events-auto">
          <Legend isNightMode={false} />
        </div>
      )}

    </div>
  );
};
