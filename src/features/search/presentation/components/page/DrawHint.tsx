import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';

/** "Draw your own area", over the map when arriving from the city explorer. */
const DrawHint: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="absolute top-20 lg:top-[calc(var(--map-dock-h,0px)+1rem)] left-4 right-4 lg:left-auto lg:right-auto lg:left-1/2 lg:-translate-x-1/2 z-[1002] animate-fade-in">
      <div
        className="bg-gradient-to-r from-primary to-blue-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3"
        style={{ boxShadow: '0 8px 32px rgba(2, 82, 205, 0.35)' }}
      >
        <div className="flex-shrink-0 w-10 h-10 bg-white/95 rounded-lg flex items-center justify-center">
          <SoftIcon name="pencil" className="w-7 h-7" />
        </div>
        <div className="flex-1 min-w-0">
          {/* Second argument is the English fallback: without it a key missing
              from every locale renders as its own path. */}
          <p className="text-sm font-semibold">{t('search:map.drawHint.title', 'Draw your own area')}</p>
          <p className="text-xs text-white/80">{t('search:map.drawHint.subtitle', 'Trace a shape on the map to search only inside it')}</p>
        </div>
        <button
          onClick={onDismiss}
          className="flex-shrink-0 p-1.5 hover:bg-white/20 rounded-full transition-colors"
          aria-label={t('search:map.drawHint.dismiss', 'Dismiss hint')}
        >
          <XMarkIcon className="w-5 h-5 text-white" />
        </button>
      </div>
    </div>
  );
};

export default DrawHint;
