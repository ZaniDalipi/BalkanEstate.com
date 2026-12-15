import React from 'react';
import { Animated } from '@/src/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';

/** The form's error line, kept in view while the form scrolls. */
const ListingFormError: React.FC<{ message: string; onClose: () => void }> = ({ message, onClose }) => (
  <Animated variant="scaleIn">
    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-3 sticky top-4 z-50 shadow-lg shadow-red-100/50">
      <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
      <span className="flex-1">{message}</span>
      <button type="button" onClick={onClose} className="text-red-400 hover:text-red-600 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  </Animated>
);

export default ListingFormError;
