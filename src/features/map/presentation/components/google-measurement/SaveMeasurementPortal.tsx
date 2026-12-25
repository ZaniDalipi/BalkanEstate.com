import React from 'react';
import { createPortal } from 'react-dom';
import type { SaveDialogProps } from './googleMeasurementProps';
import { SaveDialogHeader } from './SaveDialogHeader';
import { SaveDialogFields } from './SaveDialogFields';
import { SaveDialogStatus } from './SaveDialogStatus';
import { SaveDialogActions } from './SaveDialogActions';

/** Save Measurement Modal - portalled to the page body for proper z-index. */
export const SaveMeasurementPortal: React.FC<SaveDialogProps> = (p) => createPortal(
  <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
    <div
      className="bg-white rounded-2xl shadow-lg w-full max-w-sm mx-4 overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <SaveDialogHeader {...p} />

      {/* Form */}
      <div className="p-5 space-y-4">
        <SaveDialogFields {...p} />

        <SaveDialogStatus {...p} />
      </div>

      {/* Actions */}
      <SaveDialogActions {...p} />
    </div>
  </div>,
  document.body,
);
