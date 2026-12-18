import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  /** Show "Reset map view": a country is chosen or the visitor has moved the map. */
  canReset: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

const PILL = 'border border-[var(--bx-border)] bg-[var(--bx-surface-strong)] text-[var(--bx-accent-ink)] shadow-[var(--bx-shadow)] backdrop-blur-xl outline-none transition hover:bg-white focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)] disabled:opacity-40 disabled:hover:bg-[var(--bx-surface-strong)]';
const ICON = { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

/** The map's floating buttons: reset (top right) and zoom in/out (bottom right). */
export const MapControls: React.FC<Props> = ({ canReset, canZoomIn, canZoomOut, onReset, onZoomIn, onZoomOut }) => {
  const { t } = useTranslation('home');
  return (
    <>
      {canReset && (
        <button type="button" onClick={onReset} className={`${PILL} absolute right-3 top-3 z-10 inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold`}>
          <svg {...ICON} width={16} height={16}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
          {t('explorer.reset', 'Reset map view')}
        </button>
      )}
      <div className="absolute bottom-3 right-3 z-10 flex flex-col overflow-hidden rounded-2xl" role="group" aria-label={t('explorer.zoomControls', 'Map zoom')}>
        <button type="button" onClick={onZoomIn} disabled={!canZoomIn} aria-label={t('explorer.zoomIn', 'Zoom in')} className={`${PILL} grid h-11 w-11 place-items-center rounded-t-2xl`}>
          <svg {...ICON}><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <button type="button" onClick={onZoomOut} disabled={!canZoomOut} aria-label={t('explorer.zoomOut', 'Zoom out')} className={`${PILL} -mt-px grid h-11 w-11 place-items-center rounded-b-2xl`}>
          <svg {...ICON}><path d="M5 12h14" /></svg>
        </button>
      </div>
    </>
  );
};
