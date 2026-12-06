import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ChatMessage } from '@/types';
import { SpeakerWaveIcon } from '@/constants';
import AiOrb from '../AiOrb';

const AI_ROW = 'flex items-end gap-2.5 justify-start anim-msg-in';

/**
 * The conversation: each message (the assistant's with a replay button while
 * reading aloud is on), the thinking dots, then the outcome of a final search
 * (matches to swipe, or none).
 */
const AiChatMessages: React.FC<{
  history: ChatMessage[];
  isSpeaking: boolean;
  isSearching: boolean;
  ttsEnabled: boolean;
  onReplay: (text: string) => void;
  /** Set once the assistant has a final search: how many listings match it. */
  matchCount: number | null;
  showSwipeCards: boolean;
  onViewMatches: () => void;
}> = ({ history, isSpeaking, isSearching, ttsEnabled, onReplay, matchCount, showSwipeCards, onViewMatches }) => {
  const { t } = useTranslation(['search']);
  return (
    <>
      {history.map((msg, index) => (
        <div key={index} className={`flex items-end gap-2.5 anim-msg-in ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`} style={{ animationDelay: `${Math.min(index * 50, 300)}ms` }}>
          {msg.sender === 'ai' && <AiOrb state={isSpeaking && index === history.length - 1 ? 'speaking' : 'idle'} size="sm" />}
          <div className={`max-w-[75%] ${msg.sender === 'user'
            ? 'bg-gradient-to-br from-primary to-blue-600 text-white rounded-2xl rounded-br-md px-4 py-3 shadow-md shadow-primary/15'
            : 'bg-white text-neutral-800 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm border border-neutral-100/80'
          }`}>
            <p className="text-[13px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
            {msg.sender === 'ai' && ttsEnabled && (
              <button onClick={() => onReplay(msg.text)} className="mt-2 flex items-center gap-1 text-[10px] text-neutral-400 hover:text-primary transition-colors group">
                <SpeakerWaveIcon className="w-3 h-3 group-hover:scale-110 transition-transform" />
                <span>{t('ai.replay', 'Replay')}</span>
              </button>
            )}
          </div>
        </div>
      ))}

      {isSearching && (
        <div className={AI_ROW}>
          <AiOrb state="thinking" size="sm" />
          <div className="bg-white border border-neutral-100/80 px-5 py-3.5 rounded-2xl rounded-bl-md shadow-sm">
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map(i => <div key={i} className="w-2 h-2 bg-primary/50 rounded-full anim-dot-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
            </div>
          </div>
        </div>
      )}

      {matchCount !== null && matchCount > 0 && !isSearching && (
        <div className={AI_ROW}>
          <AiOrb state="idle" size="sm" />
          <div className="bg-white text-neutral-800 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm border border-neutral-100/80">
            <p className="text-[13px] leading-relaxed">
              {t('ai.foundSwipe', { count: matchCount, defaultValue: 'Found {{count}} properties! Swipe through them.' })}
            </p>
            {!showSwipeCards && (
              <button
                onClick={onViewMatches}
                className="mt-2 px-4 py-1.5 bg-gradient-to-r from-primary to-blue-600 text-white text-xs font-bold rounded-xl hover:shadow-md active:scale-[0.97] transition-all"
              >
                {t('ai.viewMatches', 'View Matches')}
              </button>
            )}
          </div>
        </div>
      )}

      {matchCount === 0 && !isSearching && (
        <div className={AI_ROW}>
          <AiOrb state="idle" size="sm" />
          <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-amber-50 border border-amber-200/60 shadow-sm">
            <p className="text-[13px] text-amber-800">{t('ai.noResults')}</p>
            <p className="text-[11px] mt-1 text-amber-600/80">{t('ai.tryDifferent')}</p>
          </div>
        </div>
      )}
    </>
  );
};

export default AiChatMessages;
