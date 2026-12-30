import React, { useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon, ExclamationTriangleIcon, TrashIcon, InformationCircleIcon } from '../../constants';

export type ConfirmationType = 'danger' | 'warning' | 'info';

export interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  type?: ConfirmationType;
  isLoading?: boolean;
  icon?: React.ReactNode;
  /** When true, the cancel button is styled as the primary action and confirm as secondary */
  cancelPrimary?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  type = 'danger',
  isLoading = false,
  icon,
  cancelPrimary = false,
}) => {
  const { t } = useTranslation(['common']);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const resolvedConfirmLabel = confirmLabel || t('common:confirm');
  const resolvedCancelLabel = cancelLabel || t('common:cancel');

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      const before = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      // Focus cancel button by default for safety
      cancelButtonRef.current?.focus();
      return () => {
        // A form underneath may still need the page held still
        document.body.style.overflow = before;
      };
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isLoading) {
        e.stopPropagation(); // the form underneath listens on the window and must stay open
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, isLoading, onClose]);

  const handleBackdropClick = useCallback(() => {
    if (!isLoading) {
      onClose();
    }
  }, [isLoading, onClose]);

  const handleContentClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  if (!isOpen) return null;

  // Type-based styling
  const typeStyles = {
    danger: {
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600',
      confirmButton: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
    },
    warning: {
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      confirmButton: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500',
    },
    info: {
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      confirmButton: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
    },
  };

  const styles = typeStyles[type];

  // Default icons based on type
  const defaultIcons = {
    danger: <TrashIcon className="w-6 h-6" />,
    warning: <ExclamationTriangleIcon className="w-6 h-6" />,
    info: <InformationCircleIcon className="w-6 h-6" />,
  };

  const displayIcon = icon || defaultIcons[type];

  return (
    <div
      className="fixed inset-0 bg-black/50 z-[9999] flex justify-center items-center p-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmation-title"
      aria-describedby="confirmation-message"
    >
      <div
        className="bg-white rounded-xl shadow-lg max-w-md w-full relative dialog-fit animate-fade-in"
        onClick={handleContentClick}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 transition-colors z-10 disabled:opacity-50"
          aria-label={t('common:ui.confirmationModal.close', 'Close')}
        >
          <XMarkIcon className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="p-6">
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className={`${styles.iconBg} ${styles.iconColor} p-3 rounded-full`}>
              {displayIcon}
            </div>
          </div>

          {/* Title */}
          <h3
            id="confirmation-title"
            className="text-xl font-bold text-center mb-3 text-neutral-900"
          >
            {title}
          </h3>

          {/* Message */}
          <p
            id="confirmation-message"
            className="text-neutral-600 text-center mb-6 leading-relaxed whitespace-pre-line"
          >
            {message}
          </p>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 justify-center">
            <button
              ref={cancelButtonRef}
              onClick={onClose}
              disabled={isLoading}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 ${
                cancelPrimary
                  ? 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500'
                  : 'bg-neutral-200 text-neutral-800 hover:bg-neutral-300 focus:ring-neutral-400'
              }`}
            >
              {resolvedCancelLabel}
            </button>
            <button
              ref={confirmButtonRef}
              onClick={onConfirm}
              disabled={isLoading}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 flex items-center justify-center gap-2 ${
                cancelPrimary
                  ? 'border border-red-300 text-red-600 hover:bg-red-50 focus:ring-red-400'
                  : `text-white ${styles.confirmButton}`
              }`}
            >
              {isLoading && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              )}
              {resolvedConfirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
