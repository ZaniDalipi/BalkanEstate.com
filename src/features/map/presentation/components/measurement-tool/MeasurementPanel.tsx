import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { MeasurementReadout } from './MeasurementReadout';
import type { MeasurementPoint, SavedMeasurement } from './measurementToolTypes';

interface MeasurementPanelProps {
  points: MeasurementPoint[];
  isPolygonClosed: boolean;
  isViewMode: boolean;
  viewMeasurementData: SavedMeasurement | null;
  totalDistance: number;
  perimeter: number;
  area: number;
  previewDistance: number;
  showSaveDialog: boolean;
  onClose?: () => void;
  handleUndo: () => void;
  handleClear: () => void;
  handleClosePolygon: () => void;
  handleStartNew: () => void;
  onOpenSave: () => void;
}

/** Measurement info panel - compact: the title, the numbers and the tool's buttons. */
export const MeasurementPanel: React.FC<MeasurementPanelProps> = ({
  points, isPolygonClosed, isViewMode, viewMeasurementData, totalDistance, perimeter, area, previewDistance,
  showSaveDialog, onClose, handleUndo, handleClear, handleClosePolygon, handleStartNew, onOpenSave,
}) => {
  const { t } = useTranslation();
  return (
    <div
          className="absolute bottom-36 md:bottom-24 left-4 z-[1001] bg-white rounded-lg shadow-lg p-2.5 min-w-[220px] max-w-[260px]"
      style={{ pointerEvents: 'auto' }}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-gray-800 text-sm flex items-center gap-1">
          <SoftIcon name={isViewMode ? 'eye' : 'ruler'} className="w-5 h-5" /> {isViewMode && viewMeasurementData ? viewMeasurementData.name : t('search:ui.measurementTool.measure', 'Measure')}
        </h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-lg leading-none w-5 h-5 flex items-center justify-center"
        >
          ×
        </button>
      </div>

      {/* View mode info */}
      {isViewMode && viewMeasurementData && (
        <div className="mb-2 p-1.5 bg-blue-50 rounded text-[10px] text-blue-700">
          <span className="font-medium">{t('search:ui.measurementTool.viewingSavedMeasurement', 'Viewing saved measurement')}</span>
          {viewMeasurementData.address && (
            <div className="text-blue-600 mt-0.5"><SoftIcon name="pin" className="inline-block w-3.5 h-3.5 mr-0.5 align-[-2px]" />{viewMeasurementData.address}</div>
          )}
        </div>
      )}

      {/* Instructions - compact */}
      {points.length === 0 && !isViewMode && (
        <p className="text-xs text-gray-500 mb-2">
          {t('search:ui.measurementTool.clickMapToAddPoints', 'Click map to add points')}
        </p>
      )}

      {/* Measurements display - compact */}
      <MeasurementReadout
        pointCount={points.length}
        isPolygonClosed={isPolygonClosed}
        totalDistance={totalDistance}
        perimeter={perimeter}
        area={area}
        previewDistance={previewDistance}
      />

      {/* View mode: Start New button */}
      {isViewMode && (
        <button
          onClick={handleStartNew}
          className="w-full px-2 py-1.5 mb-2 text-xs font-medium rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          <SoftIcon name="pencil" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.measurementTool.startNewMeasurement', 'Start New Measurement')}
        </button>
      )}

      {/* Action buttons - compact (only in edit mode) */}
      {!isViewMode && (
        <div className="flex gap-1.5 mb-2">
          <button
            onClick={handleUndo}
            disabled={points.length === 0}
            className="flex-1 px-2 py-1 text-[10px] font-medium rounded bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-40"
          >
            {t('search:ui.measurementTool.undo', '↩ Undo')}
          </button>
          <button
            onClick={handleClear}
            disabled={points.length === 0}
            className="flex-1 px-2 py-1 text-[10px] font-medium rounded bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-40"
          >
            {t('search:ui.measurementTool.clear', 'Clear')}
          </button>
        </div>
      )}

      {/* Close Polygon button - compact (only in edit mode) */}
      {!isViewMode && points.length >= 3 && !isPolygonClosed && (
        <button
          onClick={handleClosePolygon}
          className="w-full px-2 py-1.5 mb-2 text-xs font-medium rounded bg-emerald-600 text-white hover:bg-emerald-700"
        >
          <SoftIcon name="area" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.measurementTool.closePolygon', 'Close Polygon')}
        </button>
      )}

      {/* Save button (only in edit mode) */}
      {!isViewMode && points.length >= 2 && !showSaveDialog && (
        <button
          onClick={onOpenSave}
          className="w-full px-2 py-1.5 text-xs font-medium rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          <SoftIcon name="save" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.measurementTool.save', 'Save')}
        </button>
      )}
    </div>
  );
};
