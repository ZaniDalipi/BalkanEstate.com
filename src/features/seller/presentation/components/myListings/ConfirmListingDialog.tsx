/** A yes/no question about one listing (mark sold, available, move, delete). */
import React from 'react';
import Modal from '@/src/shared/components/classic/Modal';

interface Props {
    isOpen: boolean;
    title: string;
    message: string;
    cancelLabel: string;
    confirmLabel: string;
    /** Colour of the confirm button. */
    confirmClassName: string;
    onClose: () => void;
    onConfirm: () => void;
}

const CANCEL_BUTTON = 'px-6 py-2 border border-neutral-300 text-neutral-700 font-semibold rounded-lg hover:bg-neutral-100';

export const ConfirmListingDialog: React.FC<Props> = ({ isOpen, title, message, cancelLabel, confirmLabel, confirmClassName, onClose, onConfirm }) => (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
        <p className="text-neutral-600 mb-6 text-center">{message}</p>
        <div className="flex justify-center gap-4">
            <button onClick={onClose} className={CANCEL_BUTTON}>{cancelLabel}</button>
            <button onClick={onConfirm} className={`px-6 py-2 text-white font-semibold rounded-lg ${confirmClassName}`}>{confirmLabel}</button>
        </div>
    </Modal>
);

export { CANCEL_BUTTON };
