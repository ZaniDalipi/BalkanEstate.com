// Map3DBuildings Component
// 3D map with extruded buildings using MapLibre GL JS
// OneGeo-inspired 3D visualization with proper building extrusion
//
// Decomposed into:
//   - Map3DConstants.ts   — types, constants, utility functions
//   - use3DMap.ts         — custom hook (state, refs, callbacks, effects)
//   - Map3DControls.tsx   — control panel UI
//   - Map3DTourViewer.tsx — 360 virtual tour overlay

import React, { useState, useEffect } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useTranslation } from 'react-i18next';
import type { Map3DBuildingsProps } from './Map3DConstants';
import { TIME_LIGHTING } from './Map3DConstants';
import { use3DMap } from './use3DMap';
import { mapFloorCount } from '../../domain/mapFloorCount';
import Map3DControls from './Map3DControls';
import Map3DTourViewer from './Map3DTourViewer';
import SunIndicator from './SunIndicator';
import { reverseGeocode } from '@/src/infrastructure/geo/osmService';

/**
 * Map3DBuildings Component - OneGeo-style 3D map
 */
const Map3DBuildings: React.FC<Map3DBuildingsProps> = (props) => {
  const {
    lat,
    lng,
    address,
    title,
    height = '500px',
    heightClassName,
    enableShadowTimelapse = true,
    onNavigateToMap,
    mapDestination,
    floorNumber,
    virtualTour360Url,
  } = props;
  // No floor count on the listing: the map draws its floor as the top one (6 → 6/6).
  const totalFloors = mapFloorCount(floorNumber, props.totalFloors);

  const { t } = useTranslation(['property']);

  // Reverse geocode to get accurate address from coordinates
  const [resolvedAddress, setResolvedAddress] = useState(address);
  useEffect(() => {
    if (!lat || !lng || isNaN(lat) || isNaN(lng)) return;
    let cancelled = false;
    reverseGeocode(lat, lng).then((result) => {
      if (cancelled || !result) return;
      // Build a concise address from the structured parts
      const addr = result.address;
      if (addr) {
        const parts: string[] = [];
        const street = addr.road || addr.street;
        if (street) parts.push(street);
        if (addr.city || addr.town || addr.village) parts.push((addr.city || addr.town || addr.village)!);
        if (addr.country) parts.push(addr.country);
        if (parts.length > 0) {
          setResolvedAddress(parts.join(', '));
        }
      } else if (result.display_name) {
        setResolvedAddress(result.display_name);
      }
    });
    return () => { cancelled = true; };
  }, [lat, lng]);

  const {
    // Refs
    mapContainer,
    // State
    mapLoaded,
    showTimelapse,
    setShowTimelapse,
    is3DMode,
    showFloorIndicator,
    setShowFloorIndicator,
    showFloorLabels,
    setShowFloorLabels,
    showShadows,
    setShowShadows,
    show360Tour,
    isEnteringBuilding,
    // Computed
    hasFloorInfo,
    has360Tour,
    currentBearing,
    // Timelapse
    timelapse,
    shadowDate,
    setShadowDate,
    sunPosition,
    sunTrack,
    shadowStatus,
    showPOI,
    setShowPOI,
    // Handlers
    handleEnterBuilding,
    handleClose360Tour,
    toggle3DMode,
    flyToProperty,
  } = use3DMap({ ...props, totalFloors });

  return (
    <div
      className={`relative isolate rounded-xl overflow-hidden shadow-md ${heightClassName ?? ''}`}
      style={heightClassName ? undefined : { height }}
    >
      {/* Map container - z-0 ensures WebGL canvas stays below overlay controls on mobile */}
      <div ref={mapContainer} className="relative z-0 w-full h-full" />

      {/* Time-based lighting overlay */}
      {showTimelapse && (
        <>
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-700"
            style={{
              background: `linear-gradient(180deg,
                ${TIME_LIGHTING[timelapse.timePeriod].skyColor}40 0%,
                transparent 35%,
                transparent 65%,
                ${TIME_LIGHTING[timelapse.timePeriod].fogColor}30 100%
              )`,
            }}
          />
        </>
      )}

      {/* The sun, where it really is relative to the camera */}
      {showShadows && !show360Tour && (
        <SunIndicator
          azimuth={sunPosition.azimuth}
          altitude={sunPosition.altitude}
          bearing={currentBearing}
          sunriseAzimuth={sunTrack.sunriseAzimuth}
          sunsetAzimuth={sunTrack.sunsetAzimuth}
        />
      )}

      {/* Property info card - top left */}
      {(title || resolvedAddress) && !show360Tour && (
        <div className="absolute top-3 sm:top-4 left-2 sm:left-4 z-10">
          <div className="bg-slate-900/40 sm:bg-white/15 backdrop-blur-md backdrop-saturate-150 px-2.5 sm:px-4 py-1.5 sm:py-3 rounded-lg sm:rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] max-w-[150px] sm:max-w-[300px] border border-white/25">
            {title && <p className="font-semibold text-white text-xs sm:text-sm truncate">{title}</p>}
            {/* The address is already on the page; phones keep just the title */}
            {resolvedAddress && <p className={`${title ? 'hidden sm:block' : ''} text-[10px] sm:text-sm text-slate-300 truncate`} title={resolvedAddress}>{resolvedAddress}</p>}
          </div>
        </div>
      )}

      {/* Compass overlay - rotates with map bearing */}
      {mapLoaded && !show360Tour && (
        <div className="absolute top-2 sm:top-3 right-2 sm:right-4 z-20">
          <div
            className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-slate-900/85 backdrop-blur-sm border border-slate-600/50 shadow-lg flex items-center justify-center transition-transform"
            style={{ transform: `rotate(${-currentBearing}deg)` }}
          >
            {/* North indicator - red */}
            <div className="absolute top-0.5 sm:top-1.5 left-1/2 -translate-x-1/2 flex flex-col items-center">
              <span className="text-[9px] sm:text-[10px] font-bold text-red-400 leading-none">N</span>
              <div className="w-0.5 h-2 sm:h-2.5 bg-red-400 rounded-full mt-px" />
            </div>
            {/* South indicator */}
            <div className="absolute bottom-0.5 sm:bottom-1.5 left-1/2 -translate-x-1/2 flex flex-col items-center">
              <div className="w-0.5 h-2 sm:h-2.5 bg-slate-400 rounded-full mb-px" />
              <span className="text-[9px] sm:text-[10px] font-medium text-slate-400 leading-none">S</span>
            </div>
            {/* East indicator */}
            <div className="absolute right-0.5 sm:right-1.5 top-1/2 -translate-y-1/2 flex items-center">
              <div className="w-2 sm:w-2.5 h-0.5 bg-slate-400 rounded-full mr-px" />
              <span className="text-[9px] sm:text-[10px] font-medium text-slate-400 leading-none">E</span>
            </div>
            {/* West indicator */}
            <div className="absolute left-0.5 sm:left-1.5 top-1/2 -translate-y-1/2 flex items-center">
              <span className="text-[9px] sm:text-[10px] font-medium text-slate-400 leading-none">W</span>
              <div className="w-2 sm:w-2.5 h-0.5 bg-slate-400 rounded-full ml-px" />
            </div>
            {/* Center dot */}
            <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
          </div>
        </div>
      )}

      {/* Controls: floor indicator, 3D toggle, shadows, floor labels, timelapse, bottom buttons */}
      <Map3DControls
        is3DMode={is3DMode}
        showShadows={showShadows}
        showFloorLabels={showFloorLabels}
        showTimelapse={showTimelapse}
        show360Tour={show360Tour}
        showFloorIndicator={showFloorIndicator}
        isEnteringBuilding={isEnteringBuilding}
        enableShadowTimelapse={enableShadowTimelapse}
        hasFloorInfo={hasFloorInfo}
        has360Tour={has360Tour}
        floorNumber={floorNumber}
        totalFloors={totalFloors}
        virtualTour360Url={virtualTour360Url}
        propertyType={props.propertyType}
        showPOI={showPOI}
        toggle3DMode={toggle3DMode}
        setShowShadows={setShowShadows}
        setShowFloorLabels={setShowFloorLabels}
        setShowTimelapse={setShowTimelapse}
        setShowFloorIndicator={setShowFloorIndicator}
        setShowPOI={setShowPOI}
        flyToProperty={flyToProperty}
        handleEnterBuilding={handleEnterBuilding}
        onNavigateToMap={onNavigateToMap}
        mapDestination={mapDestination}
        timelapse={timelapse}
        shadowDate={shadowDate}
        setShadowDate={setShadowDate}
        sunPosition={sunPosition}
        shadowStatus={shadowStatus}
      />

      {/* 360 Virtual Tour overlay and entering animation */}
      <Map3DTourViewer
        show360Tour={show360Tour}
        virtualTour360Url={virtualTour360Url}
        handleClose360Tour={handleClose360Tour}
        floorNumber={floorNumber}
        isEnteringBuilding={isEnteringBuilding}
      />

      {/* Loading indicator */}
      {!mapLoaded && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-400">{t('property:map3d.loading', 'Loading 3D Map...')}</p>
          </div>
        </div>
      )}

      {/* Marker pulse animation */}
      <style>{`
        @keyframes pulse3d {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes floorPulse {
          0%, 100% { box-shadow: 0 2px 8px rgba(34,197,94,0.6); }
          50% { box-shadow: 0 2px 16px rgba(34,197,94,0.9), 0 0 20px rgba(16,185,129,0.5); }
        }
        @keyframes floorGlow {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        @keyframes doorPulse {
          0%, 100% {
            box-shadow: 0 4px 12px rgba(0,0,0,0.4), 0 0 15px rgba(34,197,94,0.6);
            transform: scale(1);
          }
          50% {
            box-shadow: 0 4px 16px rgba(0,0,0,0.5), 0 0 25px rgba(34,197,94,0.8);
            transform: scale(1.1);
          }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out forwards;
        }
        .apartment-door-marker {
          z-index: 100;
        }
      `}</style>
    </div>
  );
};

export default Map3DBuildings;
