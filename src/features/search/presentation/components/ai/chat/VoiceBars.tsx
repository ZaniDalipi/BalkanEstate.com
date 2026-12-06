import React from 'react';
import { useTranslation } from 'react-i18next';
import AiOrb from '../AiOrb';

/** While listening: the wave, what has been heard so far, and Stop. */
export const ListeningBar: React.FC<{ interimTranscript: string; onStop: () => void }> = ({ interimTranscript, onStop }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="flex-shrink-0 bg-gradient-to-r from-red-50 via-rose-50 to-orange-50 border-t border-red-100 px-4 py-3">
      <div className="flex items-center gap-3">
        <AiOrb state="listening" size="sm" />
        <div className="flex-grow min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <div className="flex items-center gap-[3px] h-5">
              {[...Array(5)].map((_, i) => <div key={i} className="w-[3px] bg-red-400 rounded-full anim-voice-wave" style={{ animationDelay: `${i * 0.08}s`, height: '100%' }} />)}
            </div>
            <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">{t('ai.listening', 'Listening')}</span>
          </div>
          <p className="text-[13px] text-red-700/80 truncate font-medium">{interimTranscript || t('ai.speakNow', 'Speak now...')}</p>
        </div>
        <button onClick={onStop} className="flex-shrink-0 px-3.5 py-1.5 bg-red-500 text-white text-[11px] font-bold rounded-full hover:bg-red-600 transition-all active:scale-95 shadow-sm">
          {t('ai.stop', 'Stop')}
        </button>
      </div>
    </div>
  );
};

/** While a reply is read aloud: Stop. */
export const SpeakingBar: React.FC<{ onStop: () => void }> = ({ onStop }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="flex-shrink-0 bg-gradient-to-r from-blue-50 via-violet-50 to-blue-50 border-t border-primary/10 px-4 py-2.5">
      <div className="flex items-center gap-3">
        <AiOrb state="speaking" size="sm" />
        <span className="text-[11px] font-semibold text-primary/70">{t('ai.speaking', 'Speaking...')}</span>
        <button onClick={onStop} className="ml-auto px-3.5 py-1.5 bg-primary/10 text-primary text-[11px] font-bold rounded-full hover:bg-primary/20 transition-all active:scale-95">
          {t('ai.stopSpeaking', 'Stop')}
        </button>
      </div>
    </div>
  );
};
