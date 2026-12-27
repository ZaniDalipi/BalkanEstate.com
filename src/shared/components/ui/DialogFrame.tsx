import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import { useSheetFocus } from '@/src/features/developments/components/shared/useSheetFocus';
import { XMarkIcon } from '@/constants';

interface Props {
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** The buttons at the bottom. They always stay in view; only what is between them and the title scrolls. */
  footer: React.ReactNode;
  children: React.ReactNode;
  /** While it saves, closing it would lose the outcome. */
  busy?: boolean;
  wide?: boolean;
  /** A short form: a card in the middle of the screen on phones too. */
  compact?: boolean;
  /** For a dialog opened from another one. */
  above?: boolean;
}

/**
 * A dialog with a form: the whole screen on phones, a centred sheet from
 * tablets up, never taller than what can be seen (also with the browser's bars
 * showing, or held sideways). `compact` keeps a short form a centred card on phones.
 */
const DialogFrame: React.FC<Props> = ({ title, subtitle, onClose, footer, children, busy = false, wide = false, compact = false, above = false }) => {
  const { t } = useTranslation(['common']);
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEscapeLayer(panel, onClose, !busy);

  useSheetFocus(panel);

  return createPortal(
    <div className={`fixed inset-0 flex justify-center bg-slate-900/60 backdrop-blur-sm animate-fade-in sm:items-center sm:p-4 ${compact ? 'items-center p-4' : 'items-stretch'} ${above ? 'z-[5010]' : 'z-[5000]'}`}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-busy={busy}
        className={`flex w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl ${compact ? 'max-h-[calc(100dvh-2rem)] rounded-2xl' : 'h-[100dvh]'} ${wide ? 'sm:max-w-4xl' : 'sm:max-w-lg'}`}>
        <div className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-4 landscape:py-2">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold leading-tight text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 landscape:hidden">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label={t('common:close', 'Close')}
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-40">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-6">{children}</div>
        <div className="flex-shrink-0 border-t border-slate-100 bg-slate-50 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-4 sm:pt-4 landscape:py-2">{footer}</div>
      </div>
    </div>,
    document.body,
  );
};

export default DialogFrame;
