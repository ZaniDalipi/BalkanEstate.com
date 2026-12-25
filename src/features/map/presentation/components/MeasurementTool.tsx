import React, { useCallback } from 'react';
import { useMeasurementTool } from './measurement-tool/useMeasurementTool';
import { MeasurementShapes } from './measurement-tool/MeasurementShapes';
import { MeasurementPointMarkers } from './measurement-tool/MeasurementPointMarkers';
import { MeasurementPanel } from './measurement-tool/MeasurementPanel';
import { SaveMeasurementDialog } from './measurement-tool/SaveMeasurementDialog';
import type { SavedMeasurement } from './measurement-tool/measurementToolTypes';

export type { SavedMeasurement };

interface MeasurementToolProps {
  enabled: boolean;
  onSave?: (measurement: SavedMeasurement) => void;
  onClose?: () => void;
  viewMeasurement?: SavedMeasurement | null; // Pre-loaded measurement to display
}

const MeasurementTool: React.FC<MeasurementToolProps> = ({ enabled, onSave, onClose, viewMeasurement }) => {
  const m = useMeasurementTool({ enabled, onSave, viewMeasurement });
  const { save } = m;
  const { setShowSaveDialog, setSaveError } = save;
  const openSaveDialog = useCallback(() => setShowSaveDialog(true), [setShowSaveDialog]);
  const cancelSave = useCallback(() => {
    setShowSaveDialog(false);
    setSaveError(null);
  }, [setShowSaveDialog, setSaveError]);

  if (!enabled) return null;

  return (
    <>
      {/* Measurement lines/polygon - rendered on overlayPane for visibility */}
      <MeasurementShapes
        points={m.points}
        previewPoints={m.previewPoints}
        cursorPosition={m.cursorPosition}
        isPolygonClosed={m.isPolygonClosed}
        isViewMode={m.isViewMode}
      />

      {/* Point markers */}
      <MeasurementPointMarkers
        points={m.points}
        isPolygonClosed={m.isPolygonClosed}
        isNearFirstPoint={m.isNearFirstPoint}
        handleClosePolygon={m.handleClosePolygon}
      />

      {/* Measurement info panel - Compact */}
      <MeasurementPanel
        points={m.points}
        isPolygonClosed={m.isPolygonClosed}
        isViewMode={m.isViewMode}
        viewMeasurementData={m.viewMeasurementData}
        totalDistance={m.totalDistance}
        perimeter={m.perimeter}
        area={m.area}
        previewDistance={m.previewDistance}
        showSaveDialog={save.showSaveDialog}
        onClose={onClose}
        handleUndo={m.handleUndo}
        handleClear={m.handleClear}
        handleClosePolygon={m.handleClosePolygon}
        handleStartNew={m.handleStartNew}
        onOpenSave={openSaveDialog}
      />

      {/* Save Modal - Portal to body for proper z-index stacking */}
      <SaveMeasurementDialog
        open={save.showSaveDialog}
        points={m.points}
        isPolygonClosed={m.isPolygonClosed}
        totalDistance={m.totalDistance}
        perimeter={m.perimeter}
        area={m.area}
        isLoggedIn={m.isLoggedIn}
        measurementName={save.measurementName}
        setMeasurementName={save.setMeasurementName}
        address={save.address}
        setAddress={save.setAddress}
        notes={save.notes}
        setNotes={save.setNotes}
        saveError={save.saveError}
        isSaving={save.isSaving}
        onCancel={cancelSave}
        handleSave={save.handleSave}
      />

      {/* Animation styles */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out forwards;
        }
      `}</style>
    </>
  );
};

export default MeasurementTool;
