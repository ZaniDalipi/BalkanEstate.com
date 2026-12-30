import React, { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import ConfirmationModal from '../components/ui/ConfirmationModal';

/**
 * For a form in a modal: use `requestClose` for the backdrop, Esc, X and Cancel, and render `question`
 * next to the modal. When something was filled in, it asks before closing; an empty form closes at once.
 */
export const useAskBeforeClosing = (filledIn: boolean, onClose: () => void) => {
  const { t } = useTranslation(['common']);
  const [asking, setAsking] = useState(false);
  const latest = useRef({ filledIn, onClose });
  latest.current = { filledIn, onClose };

  const requestClose = useCallback(() => {
    if (latest.current.filledIn) setAsking(true);
    else latest.current.onClose();
  }, []);

  const question: React.ReactNode = asking && createPortal(
    // Above every window, and its clicks don't reach the page around the form
    <div className="relative z-[100000]" onClick={(e) => e.stopPropagation()}>
      <ConfirmationModal
        isOpen
        onClose={() => setAsking(false)}
        onConfirm={() => { setAsking(false); latest.current.onClose(); }}
        title={t('common:ui.agencyCreationModal.discardChanges', 'Discard Changes?')}
        message={t('common:ui.agencyCreationModal.youHaveUnsavedChangesAre', 'You have unsaved changes. Are you sure you want to close this form?')}
        confirmLabel={t('common:ui.agencyCreationModal.discard', 'Discard')}
        cancelLabel={t('common:ui.agencyCreationModal.keepEditing', 'Keep Editing')}
        type="danger"
        cancelPrimary
      />
    </div>,
    document.body,
  );

  return { requestClose, question };
};
