import { describe, expect, it } from 'vitest';
import {
  orbStateOf, pickVoice, priceRangeLabel, propertyTypeIcon, speechLangFor, swipeImages, textForSpeech,
} from '../domain/aiAssistant';

describe('aiAssistant', () => {
  it('picks the speech language from <html lang>', () => {
    expect(speechLangFor('sq')).toBe('sq-AL');
    expect(speechLangFor('sr-ME')).toBe('sr-ME');
    expect(speechLangFor('hr-HR')).toBe('hr-HR');
    expect(speechLangFor('de')).toBe('en-US');
    expect(speechLangFor(undefined)).toBe('en-US');
  });

  it('reads replies without emoji and with single spaces', () => {
    expect(textForSpeech('Found 3 homes 🏠  in   Tirana!')).toBe('Found 3 homes in Tirana!');
    expect(textForSpeech('🏠')).toBe('');
  });

  it('prefers a Google voice in the language, then any in it, then Google English, then the first', () => {
    const v = (lang: string, name: string) => ({ lang, name });
    expect(pickVoice([v('sq-AL', 'Local'), v('sq-AL', 'Google shqip')], 'sq')?.name).toBe('Google shqip');
    expect(pickVoice([v('en-US', 'Google US'), v('sq-AL', 'Local')], 'sq')?.name).toBe('Local');
    expect(pickVoice([v('de-DE', 'Anna'), v('en-GB', 'Google UK')], 'sq')?.name).toBe('Google UK');
    expect(pickVoice([v('de-DE', 'Anna')], 'sq')?.name).toBe('Anna');
    expect(pickVoice([], 'sq')).toBeUndefined();
  });

  it('lists the main photo first, without repeating it', () => {
    expect(swipeImages({ imageUrl: 'a', images: [{ url: 'a', tag: 'other' }, { url: 'b', tag: 'other' }] } as never)).toEqual(['a', 'b']);
    expect(swipeImages({ imageUrl: '', images: undefined } as never)).toEqual([]);
  });

  it('labels the price pill', () => {
    expect(priceRangeLabel({ minPrice: 50000, maxPrice: 80000 })).toBe('€50.000 - €80.000');
    expect(priceRangeLabel({ minPrice: 50000 })).toBe('≥ €50.000');
    expect(priceRangeLabel({ maxPrice: 80000 })).toBe('≤ €80.000');
    expect(priceRangeLabel({})).toBeNull();
  });

  it('maps property types to icons and states to the orb', () => {
    expect(propertyTypeIcon('villa')).toBe('landmark');
    expect(propertyTypeIcon('castle')).toBe('home');
    expect(orbStateOf({ isListening: true, isSpeaking: true, isSearching: true })).toBe('listening');
    expect(orbStateOf({ isListening: false, isSpeaking: true, isSearching: true })).toBe('speaking');
    expect(orbStateOf({ isListening: false, isSpeaking: false, isSearching: true })).toBe('thinking');
    expect(orbStateOf({ isListening: false, isSpeaking: false, isSearching: false })).toBe('idle');
  });
});
