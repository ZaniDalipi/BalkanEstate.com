import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { pickVoice, speechLangFor, textForSpeech } from '../../../domain/aiAssistant';

const speechLang = () => speechLangFor(document.documentElement.lang);

/**
 * The assistant's voice: listening in the page's language (Balkan aware) and
 * reading replies aloud.
 *
 * - Listening fills the input as it hears; when it stops, what was heard is sent.
 * - A voice session (started with the mic) listens again 400ms after each
 *   reply has been read, until the user stops it.
 * - Everything stops on unmount.
 */
export function useVoiceAssistant({ setInput, send }: {
  setInput: React.Dispatch<React.SetStateAction<string>>;
  /** Sends what was heard. */
  send: (text: string) => void;
}) {
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [autoListenAfterSpeak, setAutoListenAfterSpeak] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isVoiceSessionRef = useRef(false);
  // The latest callbacks, so a reply read aloud long ago still listens and sends with today's state.
  const sendRef = useRef(send);
  const listenRef = useRef<() => void>(() => {});
  useEffect(() => { sendRef.current = send; });

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    setVoiceSupported(!!SR);
  }, []);

  const stopSpeaking = useCallback(() => { window.speechSynthesis?.cancel(); setIsSpeaking(false); }, []);

  const speak = useCallback((text: string) => {
    if (!ttsEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const clean = textForSpeech(text);
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.rate = 1.05; u.pitch = 1.0; u.volume = 1.0;
    const voice = pickVoice(window.speechSynthesis.getVoices(), speechLang().split('-')[0]);
    if (voice) u.voice = voice;
    u.onstart = () => setIsSpeaking(true);
    u.onend = () => {
      setIsSpeaking(false);
      if (isVoiceSessionRef.current && autoListenAfterSpeak) setTimeout(() => listenRef.current(), 400);
    };
    u.onerror = () => setIsSpeaking(false);
    utteranceRef.current = u;
    window.speechSynthesis.speak(u);
  }, [ttsEnabled, autoListenAfterSpeak]);

  const listen = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    stopSpeaking();
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = speechLang();
    rec.onstart = () => { setIsListening(true); setInterimTranscript(''); };
    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '', fin = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const heard = event.results[i][0].transcript;
        if (event.results[i].isFinal) fin += heard; else interim += heard;
      }
      if (fin) { setInput(fin); setInterimTranscript(''); } else setInterimTranscript(interim);
    };
    rec.onerror = () => { setIsListening(false); setInterimTranscript(''); };
    rec.onend = () => {
      setIsListening(false);
      setInput(prev => { if (prev.trim()) setTimeout(() => sendRef.current(prev.trim()), 100); return prev; });
    };
    recognitionRef.current = rec;
    rec.start();
  }, [setInput, stopSpeaking]);
  useEffect(() => { listenRef.current = listen; }, [listen]);

  const startListening = useCallback(() => { isVoiceSessionRef.current = true; setAutoListenAfterSpeak(true); listen(); }, [listen]);
  const stopListening = useCallback(() => { recognitionRef.current?.stop(); isVoiceSessionRef.current = false; setAutoListenAfterSpeak(false); }, []);

  useEffect(() => () => { recognitionRef.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
  }, []);

  const toggleTts = useCallback(() => {
    if (isSpeaking) stopSpeaking();
    setTtsEnabled(prev => !prev);
  }, [isSpeaking, stopSpeaking]);

  return {
    isListening, isSpeaking, voiceSupported, interimTranscript, ttsEnabled,
    clearInterim: () => setInterimTranscript(''),
    speak, stopSpeaking, startListening, stopListening, toggleTts,
  };
}
