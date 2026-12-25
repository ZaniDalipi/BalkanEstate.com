import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { SaveMeasurementSummary } from './SaveMeasurementSummary';
import { SaveMeasurementForm } from './SaveMeasurementForm';
import type { MeasurementPoint } from './measurementToolTypes';

interface SaveMeasurementDialogProps {
  open: boolean;
  points: MeasurementPoint[];
  isPolygonClosed: boolean;
  totalDistance: number;
  perimeter: number;
  area: number;
  isLoggedIn: boolean;
  measurementName: string;
  setMeasurementName: (value: string) => void;
  address: string;
  setAddress: (value: string) => void;
  notes: string;
  setNotes: (value: string) => void;
  saveError: string | null;
  isSaving: boolean;
  onCancel: () => void;
  handleSave: () => void;
}

/** Save Modal - Portal to body for proper z-index stacking. */
export const SaveMeasurementDialog: React.FC<SaveMeasurementDialogProps> = ({
  open, points, isPolygonClosed, totalDistance, perimeter, area, isLoggedIn,
  measurementName, setMeasurementName, address, setAddress, notes, setNotes, saveError, isSaving, onCancel, handleSave,
}) => {
  const { t } = useTranslation();
  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center"
      style={{ pointerEvents: 'auto' }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Modal content */}
      <div className="relative bg-white rounded-xl shadow-lg p-5 w-full max-w-md mx-4 animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <SoftIcon name="save" className="w-6 h-6" />
            {t('search:ui.measurementTool.saveMeasurement', 'Save Measurement')}
          </h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
          >
            ×
          </button>
        </div>

        {/* Measurement summary */}
        <SaveMeasurementSummary
          pointCount={points.length}
          isPolygonClosed={isPolygonClosed}
          totalDistance={totalDistance}
          perimeter={perimeter}
          area={area}
        />

        {/* Login notice */}
        {!isLoggedIn && (
          <div className="text-sm text-amber-700 bg-amber-50 p-3 rounded-lg mb-4 flex items-start gap-2">
            <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
            <span>{t('search:ui.measurementTool.logInToSaveMeasurements', 'Log in to save measurements to your profile. Otherwise, they will be saved locally.')}</span>
          </div>
        )}

        {/* Form */}
        <SaveMeasurementForm
          measurementName={measurementName}
          setMeasurementName={setMeasurementName}
          address={address}
          setAddress={setAddress}
          notes={notes}
          setNotes={setNotes}
        />

        {/* Error */}
        {saveError && (
          <div className="mt-3 text-sm text-red-600 bg-red-50 p-3 rounded-lg flex items-start gap-2">
            <SoftIcon name="xmark" className="w-6 h-6 flex-shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 mt-5">
          <button
            onClick={onCancel}
            disabled={isSaving}
            className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 transition-colors"
          >
            {t('search:ui.measurementTool.cancel', 'Cancel')}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Saving...</span>
              </>
            ) : (
              <>
                <SoftIcon name="save" className="w-5 h-5" />
                <span>{t('search:ui.measurementTool.saveTo', 'Save to')} {isLoggedIn ? t('search:ui.measurementTool.profile', 'Profile') : t('search:ui.measurementTool.device', 'Device')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
