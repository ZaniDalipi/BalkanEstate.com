import React from 'react';
import { useTranslation } from 'react-i18next';
import { MicrophoneIcon } from '@/constants';
import AiOrb from '../AiOrb';

/** Before the first message: what the assistant does, the mic (when the browser can listen), and four example questions. */
const AiEmptyState: React.FC<{ onSelect: (text: string) => void; onMicClick: () => void; voiceSupported: boolean }> = ({ onSelect, onMicClick, voiceSupported }) => {
  const { t } = useTranslation(['search']);
  const suggestions = [
    t('ai.suggestion1', 'Apartment in Tirana under 80k'),
    t('ai.suggestion2', '3-bed house in Belgrade'),
    t('ai.suggestion3', 'Villa with sea view in Croatia'),
    t('ai.suggestion4', 'Modern flat in Sofia'),
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full px-4 text-center">
      <div className="anim-orb-float mb-5"><AiOrb state="idle" size="lg" /></div>
      <h3 className="text-lg font-bold text-neutral-800 mb-1 anim-chip-in" style={{ animationDelay: '100ms' }}>
        {t('ai.assistantTitle', 'Property Assistant')}
      </h3>
      <p className="text-[13px] text-neutral-500 mb-5 max-w-[280px] anim-chip-in" style={{ animationDelay: '200ms' }}>
        {t('ai.assistantHint', 'Ask me anything about properties — type or use your voice')}
      </p>
      {voiceSupported && (
        <div className="anim-chip-in mb-6" style={{ animationDelay: '300ms' }}>
          <button onClick={onMicClick} className="group relative w-14 h-14 rounded-full bg-gradient-to-br from-primary to-blue-600 text-white flex items-center justify-center shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 hover:scale-110 active:scale-95 transition-all duration-300">
            <MicrophoneIcon className="w-6 h-6 group-hover:scale-110 transition-transform" />
          </button>
          <p className="text-[11px] text-neutral-400 mt-2 font-medium">{t('ai.tapToSpeak', 'Tap to speak')}</p>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2 max-w-sm">
        {suggestions.map((text, i) => (
          <button key={i} onClick={() => onSelect(text)} className="anim-chip-in px-3.5 py-2 text-xs bg-white border border-neutral-200/70 text-neutral-600 rounded-2xl hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-all duration-200 shadow-sm hover:shadow-md" style={{ animationDelay: `${400 + i * 80}ms` }}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
};

export default AiEmptyState;
