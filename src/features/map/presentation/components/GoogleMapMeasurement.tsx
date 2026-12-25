/**
 * GoogleMapMeasurement - Measurement tool panel and save measurement modal
 * Includes distance/area drawing UI, measurement results, and save form.
 * Extracted from GoogleMapComponent.tsx
 */

import React from 'react';
import type { GoogleMapMeasurementProps } from './google-measurement/googleMeasurementProps';
import { MeasurementToolPanel } from './google-measurement/MeasurementToolPanel';
import { SaveMeasurementPortal } from './google-measurement/SaveMeasurementPortal';

export type { GoogleMapMeasurementProps } from './google-measurement/googleMeasurementProps';

const GoogleMapMeasurement: React.FC<GoogleMapMeasurementProps> = (props) => (
  <>
    {/* Measurement Tool Panel */}
    {props.showMeasurement && <MeasurementToolPanel {...props} />}

    {/* Save Measurement Modal - Portal to body for proper z-index */}
    {props.showSaveModal && props.pendingMeasurement && (
      <SaveMeasurementPortal {...props} pendingMeasurement={props.pendingMeasurement} />
    )}
  </>
);

export default GoogleMapMeasurement;
