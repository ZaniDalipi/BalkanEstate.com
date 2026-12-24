import React from 'react';
import { useTranslation } from 'react-i18next';
import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@/src/shared/icons';
import type { OrbState } from '../../../../domain/aiAssistant';
import AiOrb from '../AiOrb';

/** Once the chat has started: the orb, what the assistant is doing, and the read-aloud switch. */
const AiChatHeader: React.FC<{ orbState: OrbState; ttsEnabled: boolean; onToggleTts: () => void }> = ({ orbState, ttsEnabled, onToggleTts }) => {
  const { t } = useTranslation(['search']);
  const status = orbState === 'listening' ? t('ai.listening', 'Listening') + '...'
    : orbState === 'speaking' ? t('ai.speaking', 'Speaking') + '...'
    : orbState === 'thinking' ? t('ai.searching') + '...'
    : t('ai.ready', 'Ready to help');
  return (
    <div className="flex-shrink-0 flex items-center justify-between px-4 py-2.5 bg-white/80 backdrop-blur-md border-b border-neutral-100/80">
      <div className="flex items-center gap-2.5">
        <AiOrb state={orbState} size="sm" />
        <div>
          <span className="text-xs font-bold text-neutral-800">{t('ai.assistantTitle', 'Property Assistant')}</span>
          <p className="text-[10px] text-neutral-400 font-medium">{status}</p>
        </div>
      </div>
      <button
        onClick={onToggleTts}
        className={`p-2 rounded-xl transition-all duration-200 ${ttsEnabled ? 'text-primary bg-primary/10 hover:bg-primary/15' : 'text-neutral-400 bg-neutral-100 hover:bg-neutral-200'}`}
      >
        {ttsEnabled ? <SpeakerWaveIcon className="w-4 h-4" /> : <SpeakerXMarkIcon className="w-4 h-4" />}
      </button>
    </div>
  );
};

export default AiChatHeader;
