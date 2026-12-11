import { useCallback, useEffect, useState } from 'react';

/**
 * Closing the viewing modal: the page behind does not scroll while it is
 * open; Escape and the backdrop close it, but not while sending, and with
 * unsaved changes they ask first (the confirmation handles its own Escape).
 */
export function useViewingDismiss(input: { isOpen: boolean; isSubmitting: boolean; hasUnsavedChanges: boolean; onClose: () => void }) {
    const { isOpen, isSubmitting, hasUnsavedChanges, onClose } = input;
    const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

    useEffect(() => { if (!isOpen) setShowCloseConfirmation(false); }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previousOverflow; };
    }, [isOpen]);

    const requestClose = useCallback(() => {
        if (isSubmitting) return;
        if (hasUnsavedChanges) setShowCloseConfirmation(true);
        else onClose();
    }, [isSubmitting, hasUnsavedChanges, onClose]);

    useEffect(() => {
        if (!isOpen) return;
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            if (showCloseConfirmation || isSubmitting) return;
            requestClose();
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, showCloseConfirmation, isSubmitting, requestClose]);

    return { showCloseConfirmation, setShowCloseConfirmation, requestClose };
}
