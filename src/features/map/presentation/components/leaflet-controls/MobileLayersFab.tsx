import React from 'react';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<
  MapFilterControlsProps,
  | 'showCadastre'
  | 'showLandmarks'
  | 'show3DBuildings'
  | 'showMeasurement'
  | 'isLayerMenuOpen'
  | 'setIsLayerMenuOpen'
>;

/** The phone layers button, with a badge counting the layers on. */
export const MobileLayersFab: React.FC<Props> = ({ showCadastre, showLandmarks, show3DBuildings, showMeasurement, isLayerMenuOpen, setIsLayerMenuOpen }) => {
  return (
    <button
      onClick={() => setIsLayerMenuOpen(!isLayerMenuOpen)}
      className={`pointer-events-auto w-14 h-14 rounded-full shadow-md flex items-center justify-center active:scale-95 border ${
        isLayerMenuOpen ? 'bg-neutral-800 text-white border-neutral-700' : 'text-neutral-700 border-white/40'
      }`}
      style={{
        boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
        ...(isLayerMenuOpen ? {} : {
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        }),
      }}
    >
      <svg
        className="w-7 h-7"
        style={{
          transform: isLayerMenuOpen ? 'rotate(45deg)' : 'rotate(0deg)',
          transition: 'transform 0.15s ease-out',
        }}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2.5}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
      </svg>
      {/* Active layers badge */}
      {!isLayerMenuOpen && (showLandmarks || show3DBuildings || showCadastre || showMeasurement) && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md">
          {[showLandmarks, show3DBuildings, showCadastre, showMeasurement].filter(Boolean).length}
        </span>
      )}
    </button>
  );
};
