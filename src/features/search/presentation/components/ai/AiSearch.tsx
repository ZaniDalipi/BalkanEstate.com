import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { AiSearchQuery, ChatMessage, Property } from '@/src/shared/types/models';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { orbStateOf } from '../../../domain/aiAssistant';
import { useVoiceAssistant } from '../../hooks/ai/useVoiceAssistant';
import { useAiChat } from '../../hooks/ai/useAiChat';
import { useAiMatches } from '../../hooks/ai/useAiMatches';
import AiMessageLimitModal from './AiMessageLimitModal';
import AssistantStyles from './AssistantStyles';
import AiChatHeader from './chat/AiChatHeader';
import AiChatInput from './chat/AiChatInput';
import AiChatMessages from './chat/AiChatMessages';
import AiEmptyState from './chat/AiEmptyState';
import { ListeningBar, SpeakingBar } from './chat/VoiceBars';
import SwipeModal from './swipe/SwipeModal';

interface AiSearchProps {
  properties: Property[];
  onApplyFilters: (query: AiSearchQuery) => void;
  isMobile: boolean;
  history: ChatMessage[];
  onHistoryChange: (history: ChatMessage[]) => void;
}

/**
 * The property assistant: a chat (typed or spoken, replies read aloud) that
 * ends in a search. The search is applied to the list and map, and its
 * matches open as a deck of cards to swipe; "Proceed" applies it again.
 */
const AiSearch: React.FC<AiSearchProps> = ({ properties, onApplyFilters, history, onHistoryChange }) => {
  const [input, setInput] = useState('');
  const [showSwipeCards, setShowSwipeCards] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // The voice sends what it heard through the chat, which is created after it.
  const sendRef = useRef<(text: string) => void>(() => {});
  const voice = useVoiceAssistant({ setInput, send: (text) => sendRef.current(text) });
  const hideDeck = useCallback(() => setShowSwipeCards(false), []);
  const chat = useAiChat({
    history, onHistoryChange, properties, input, setInput,
    clearInterim: voice.clearInterim, speak: voice.speak, onSendStart: hideDeck,
  });
  useEffect(() => { sendRef.current = (text) => { void chat.send(text); }; });
  const openDeck = useCallback(() => setShowSwipeCards(true), []);
  const matched = useAiMatches({ finalQuery: chat.finalQuery, properties, onApplyFilters, openDeck });

  useEffect(() => {
    if (history.length > 0 && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [history, chat.isSearching, chat.finalQuery, matched, showSwipeCards]);

  const selectSuggestion = (text: string) => { setInput(text); setTimeout(() => chat.send(text), 50); };
  const orbState = orbStateOf({ isListening: voice.isListening, isSpeaking: voice.isSpeaking, isSearching: chat.isSearching });

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-neutral-50 to-white rounded-xl overflow-hidden border border-neutral-200/50 shadow-sm">
      <AssistantStyles />
      {history.length > 0 && <AiChatHeader orbState={orbState} ttsEnabled={voice.ttsEnabled} onToggleTts={voice.toggleTts} />}

      <div ref={scrollContainerRef} className="flex-grow min-h-0 p-4 space-y-3 overflow-y-auto">
        {history.length === 0 && !chat.isSearching ? (
          <AiEmptyState onSelect={selectSuggestion} onMicClick={voice.startListening} voiceSupported={voice.voiceSupported} />
        ) : (
          <AiChatMessages
            history={history}
            isSpeaking={voice.isSpeaking}
            isSearching={chat.isSearching}
            ttsEnabled={voice.ttsEnabled}
            onReplay={voice.speak}
            matchCount={chat.finalQuery ? matched.length : null}
            showSwipeCards={showSwipeCards}
            onViewMatches={openDeck}
          />
        )}
      </div>

      {voice.isListening && <ListeningBar interimTranscript={voice.interimTranscript} onStop={voice.stopListening} />}
      {voice.isSpeaking && !voice.isListening && <SpeakingBar onStop={voice.stopSpeaking} />}

      <AiChatInput
        input={input}
        onInputChange={setInput}
        onSend={() => chat.send()}
        isSearching={chat.isSearching}
        isListening={voice.isListening}
        isSpeaking={voice.isSpeaking}
        interimTranscript={voice.interimTranscript}
        voiceSupported={voice.voiceSupported}
        onStartListening={voice.startListening}
        onStopListening={voice.stopListening}
        proceedQuery={chat.finalQuery && !showSwipeCards ? chat.finalQuery : null}
        matchCount={matched.length}
        onProceed={() => { if (chat.finalQuery) onApplyFilters(chat.finalQuery); }}
      />

      <SwipeModal
        isOpen={showSwipeCards && matched.length > 0}
        properties={matched}
        onClose={hideDeck}
        onGoToFavorites={() => navigate(paths.savedProperties())}
      />
      <AiMessageLimitModal isOpen={chat.showLimitModal} onClose={chat.closeLimitModal} limitInfo={chat.limitInfo} />
    </div>
  );
};

export default AiSearch;
