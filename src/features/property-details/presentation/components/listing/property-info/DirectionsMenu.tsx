import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { openExternalUrl } from '@/src/shared/utils/pwa';
import type { DirectionsApp } from '../../../../domain/directions';

/** The Directions button and its map-app chooser; a tap outside closes it. */
export const DirectionsMenu: React.FC<{ apps: DirectionsApp[] }> = ({ apps }) => {
  const { t } = useTranslation(['property', 'agents']);
  const [open, setOpen] = useState(false);

  // openExternalUrl runs inside this click, so the open stays inside the user
  // gesture and works in mobile browsers and installed PWAs.
  const choose = (url: string) => {
    openExternalUrl(url);
    setOpen(false);
  };

  return (
    <div className="relative flex-shrink-0">
      <button
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-white text-xs sm:text-sm font-medium hover:bg-primary/90 active:scale-95 transition-all shadow-sm "
        aria-label={t('actions.getDirections', 'Get Directions')}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
        </svg>
        <span className="hidden sm:inline">{t('actions.getDirections', 'Directions')}</span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            role="menu"
            aria-label={t('actions.getDirections', 'Get Directions')}
            className="absolute right-0 top-full mt-2 z-50 w-44 rounded-xl bg-white shadow-md ring-1 ring-black/5 border border-neutral-100 overflow-hidden py-1"
          >
            {apps.map((p) => (
              <button
                key={p.name}
                role="menuitem"
                onClick={() => choose(p.url)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 active:bg-neutral-100 transition-colors text-left"
              >
                <SoftIcon name={p.icon} className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium">{p.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
