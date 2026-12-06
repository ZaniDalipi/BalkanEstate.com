import React from 'react';
import { useTranslation } from 'react-i18next';
import { EyeIcon, HeartIcon, XMarkIcon } from '@/constants';
import AiOrb from '../AiOrb';

const glassButton = (rgb: string): React.CSSProperties => ({
  background: `linear-gradient(135deg, rgba(${rgb},0.1) 0%, rgba(${rgb},0.05) 100%)`,
  backdropFilter: 'blur(12px)',
  border: `2px solid rgba(${rgb},0.3)`,
  boxShadow: `0 0 20px rgba(${rgb},0.15), inset 0 1px 0 rgba(255,255,255,0.1)`,
});

/** The deck's header: title, position, saved count and close. */
export const SwipeHeader: React.FC<{ position: number; total: number; savedCount: number; onClose: () => void }> = ({ position, total, savedCount, onClose }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="flex items-center justify-between w-full mb-4 px-1 py-2.5 rounded-2xl" style={{
      background: 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)',
      backdropFilter: 'blur(16px)',
      border: '1px solid rgba(255,255,255,0.1)',
      padding: '10px 14px',
    }}>
      <div className="flex items-center gap-2.5">
        <AiOrb state="idle" size="sm" />
        <div>
          <span className="text-sm font-bold text-white">{t('ai.swipeTitle', 'Your Matches')}</span>
          <p className="text-[10px] text-white/40 font-medium">{position} / {total}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-bold text-green-400 px-3 py-1 rounded-full" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)' }}>
          {savedCount} {t('ai.saved', 'saved')}
        </span>
        <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-all hover:scale-110" style={{
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}>
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/** Skip, visit and save under the cards, then the swipe hint. */
export const SwipeButtons: React.FC<{ onSkip: () => void; onVisit: () => void; onSave: () => void }> = ({ onSkip, onVisit, onSave }) => {
  const { t } = useTranslation(['search']);
  return (
    <>
      <div className="flex items-center justify-center gap-5 mt-5">
        <button onClick={onSkip} className="w-14 h-14 rounded-full flex items-center justify-center text-red-400 hover:scale-110 active:scale-90 transition-all" style={glassButton('239,68,68')}>
          <XMarkIcon className="w-6 h-6" />
        </button>
        <button onClick={onVisit} className="w-12 h-12 rounded-full flex items-center justify-center text-blue-400 hover:scale-110 active:scale-90 transition-all" style={glassButton('59,130,246')}>
          <EyeIcon className="w-5 h-5" />
        </button>
        <button onClick={onSave} className="w-14 h-14 rounded-full flex items-center justify-center text-green-400 hover:scale-110 active:scale-90 transition-all" style={glassButton('34,197,94')}>
          <HeartIcon className="w-6 h-6" />
        </button>
      </div>
      <p className="text-[11px] text-white/30 mt-3 text-center font-medium tracking-wide">
        {t('ai.swipeHint', 'Swipe right to save, left to skip')}
      </p>
    </>
  );
};
