import { useCallback, useRef, useState } from 'react';

/**
 * Speech-to-text for the search box, where the browser has it. `onHeard`
 * gets what was said; listening stops on a result, an error or the end.
 */
export function useVoiceSearch(onHeard: (transcript: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [supported] = useState(() =>
    typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window),
  );
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const onHeardRef = useRef(onHeard);
  onHeardRef.current = onHeard;

  const start = useCallback(() => {
    if (!supported) return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      onHeardRef.current(event.results[0][0].transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [supported]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  return { supported, isListening, start, stop };
}
