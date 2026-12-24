import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { cn } from '@/src/shared/utils/cn';

/**
 * The details' close button, the iOS sheet way: a small glass circle with
 * the X, inside a full 44px tap area. Placed by its caller (in the phone
 * sheet's header beside the handle; in the corner of the desktop card).
 */
export const SheetCloseButton: React.FC<{ onClose: () => void; className?: string }> = ({ onClose, className }) => {
  const { t } = useTranslation('developments');
  return (
    <button
      type="button"
      onClick={onClose}
      data-autofocus
      aria-label={t('explorer.drawer.close', 'Close')}
      className={cn('group flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', className)}
    >
      <span className="thumb-glass relative flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition-transform group-hover:text-slate-900 group-active:scale-90 motion-reduce:transition-none">
        <X className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
      </span>
    </button>
  );
};
