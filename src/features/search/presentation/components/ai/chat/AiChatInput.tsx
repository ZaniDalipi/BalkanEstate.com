import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AiSearchQuery } from '@/types';
import { MicrophoneIcon, PaperAirplaneIcon, StopCircleIcon } from '@/constants';
import AiFilterPills from './AiFilterPills';

/**
 * The message box. Above it, once there is a final search and the deck is
 * closed, the search as pills and "Proceed (n)". Enter sends unless the
 * assistant is listening or speaking; the mic shows when the browser can listen.
 */
const AiChatInput: React.FC<{
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  isSearching: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  interimTranscript: string;
  voiceSupported: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  /** The final search to proceed with, when the deck is closed. */
  proceedQuery: AiSearchQuery | null;
  matchCount: number;
  onProceed: () => void;
}> = (p) => {
  const { t } = useTranslation(['search']);
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (!p.isListening && !p.isSpeaking) p.onSend(); }}
      className="flex-shrink-0 p-3 bg-white/90 backdrop-blur-sm border-t border-neutral-100/80 space-y-2"
    >
      {p.proceedQuery && (
        <div className="pb-2.5 border-b border-neutral-100/60">
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5"><AiFilterPills query={p.proceedQuery} /></div>
          <button type="button" onClick={p.onProceed} className="w-full py-2.5 bg-gradient-to-r from-primary to-blue-600 text-white font-bold rounded-xl shadow-md shadow-primary/20 hover:shadow-lg active:scale-[0.98] transition-all text-sm">
            {t('ai.proceed')} ({p.matchCount})
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <input
          type="text"
          value={p.isListening ? p.interimTranscript : p.input}
          onChange={(e) => p.onInputChange(e.target.value)}
          placeholder={p.isListening ? t('ai.listening', 'Listening...') : t('ai.placeholder')}
          className="flex-grow px-4 py-3 text-[13px] text-neutral-800 bg-neutral-50/80 border border-neutral-200/60 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 focus:bg-white disabled:opacity-50 transition-all placeholder:text-neutral-400"
          disabled={p.isSearching || p.isListening}
        />
        {p.voiceSupported && (
          p.isListening ? (
            <button type="button" onClick={p.onStopListening} className="relative bg-red-500 text-white rounded-2xl p-3 hover:bg-red-600 transition-all active:scale-90 flex-shrink-0 shadow-md shadow-red-500/25" aria-label={t('search:ui.aiSearch.stopRecording', 'Stop recording')}>
              <span className="absolute inset-0 rounded-2xl bg-red-400 anim-ring-pulse opacity-30" />
              <StopCircleIcon className="w-5 h-5 relative z-10" />
            </button>
          ) : (
            <button type="button" onClick={p.onStartListening} disabled={p.isSearching} className="bg-gradient-to-br from-primary to-blue-600 text-white rounded-2xl p-3 hover:shadow-lg hover:shadow-primary/30 hover:scale-105 disabled:from-neutral-200 disabled:to-neutral-200 disabled:text-neutral-400 disabled:shadow-none transition-all duration-200 active:scale-90 flex-shrink-0 shadow-md shadow-primary/20" aria-label={t('search:ui.aiSearch.startVoiceAssistant', 'Start voice assistant')}>
              <MicrophoneIcon className="w-5 h-5" />
            </button>
          )
        )}
        {!p.isListening && (
          <button type="submit" disabled={p.isSearching || !p.input.trim()} className="bg-neutral-800 text-white rounded-2xl p-3 hover:bg-neutral-900 hover:scale-105 disabled:bg-neutral-200 disabled:text-neutral-400 transition-all duration-200 active:scale-90 flex-shrink-0 shadow-sm">
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        )}
      </div>
    </form>
  );
};

export default AiChatInput;
