import type React from 'react';
import type { MeasurementPoint, LocalMeasurement } from '../../../domain/measureMath';

/** What the Google map hands its measuring panel and save dialog. */
export interface GoogleMapMeasurementProps {
  showMeasurement: boolean;
  setShowMeasurement: (show: boolean) => void;
  measurementMode: 'distance' | 'area';
  setMeasurementMode: (mode: 'distance' | 'area') => void;
  measurementPoints: MeasurementPoint[];
  setMeasurementPoints: React.Dispatch<React.SetStateAction<MeasurementPoint[]>>;
  measurementDistance: number;
  measurementArea: number;
  measurementPerimeter: number;
  handleOpenSaveModal: () => void;
  handleQuickSave: () => void;
  handleSaveMeasurementToBackend: () => void;
  isAuthenticated: boolean;

  // Save modal
  showSaveModal: boolean;
  setShowSaveModal: (show: boolean) => void;
  pendingMeasurement: LocalMeasurement | null;
  setPendingMeasurement: (m: LocalMeasurement | null) => void;
  savingMeasurement: boolean;
  measurementName: string;
  setMeasurementName: (name: string) => void;
  measurementAddress: string;
  setMeasurementAddress: (addr: string) => void;
  measurementNotes: string;
  setMeasurementNotes: (notes: string) => void;
  measurementSaveError: string | null;
  setMeasurementSaveError: (err: string | null) => void;
  measurementCount: number;
  measurementMaxAllowed: number;
  measurementIsPro: boolean;
  isAtMeasurementLimit: boolean;
}

/** The save dialog's props: shown only with a measurement waiting to be saved. */
export type SaveDialogProps = Omit<GoogleMapMeasurementProps, 'pendingMeasurement'> & { pendingMeasurement: LocalMeasurement };
