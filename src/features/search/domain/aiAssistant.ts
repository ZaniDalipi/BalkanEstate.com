import type { AiSearchQuery, Property } from '@/src/shared/types';
import type { SoftIconName } from '@/src/shared/illustrations/types';

/** Speech recognition and voice languages per site language. */
const BALKAN_SPEECH_LANGS: Record<string, string> = {
    en: 'en-US', sq: 'sq-AL', sr: 'sr-RS', hr: 'hr-HR', bs: 'bs-BA',
    mk: 'mk-MK', bg: 'bg-BG', ro: 'ro-RO', el: 'el-GR', me: 'sr-ME',
};

/**
 * The speech language for the page's `<html lang>`. Montenegrin is "sr-ME"
 * there (see htmlLang in src/i18n); unknown languages fall back to English.
 */
export function speechLangFor(htmlLang: string | undefined): string {
    if (htmlLang?.toLowerCase() === 'sr-me') return BALKAN_SPEECH_LANGS.me;
    const lang = htmlLang?.split('-')[0] || 'en';
    return BALKAN_SPEECH_LANGS[lang] || BALKAN_SPEECH_LANGS.en;
}

/** A reply as it is read aloud: letters, numbers, punctuation and spaces only (no emoji), spaces collapsed. */
export const textForSpeech = (text: string): string =>
    text.replace(/[^\p{L}\p{N}\p{P}\p{Z}]/gu, '').replace(/\s+/g, ' ').trim();

interface VoiceLike { lang: string; name: string }

/** The voice to read with: a Google voice in the language, any in it, a Google English one, or the first. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], lang: string): V | undefined {
    return voices.find(v => v.lang.startsWith(lang) && v.name.includes('Google'))
        || voices.find(v => v.lang.startsWith(lang))
        || voices.find(v => v.lang.startsWith('en') && v.name.includes('Google'))
        || voices[0];
}

/** A listing's photos for the swipe card: the main one first, then the others without repeating it. */
export function swipeImages(property: Pick<Property, 'imageUrl' | 'images'>): string[] {
    const imgs: string[] = [];
    if (property.imageUrl) imgs.push(property.imageUrl);
    if (property.images && Array.isArray(property.images)) {
        property.images.forEach((img) => {
            const url = typeof img === 'string' ? img : img?.url;
            if (url && url !== property.imageUrl) imgs.push(url);
        });
    }
    return imgs;
}

/** The icon of each property type in the filter pills. */
const PROPERTY_TYPE_ICONS: Record<string, SoftIconName> = {
    house: 'home', apartment: 'building', villa: 'landmark', land: 'tree', commercial: 'store',
};
export const propertyTypeIcon = (type: string): SoftIconName => PROPERTY_TYPE_ICONS[type] || 'home';

const euro = (v: number) => `€${new Intl.NumberFormat('de-DE').format(v)}`;

/** The price pill: "€a - €b", "≥ €a", "≤ €b", or nothing. */
export function priceRangeLabel(query: Pick<AiSearchQuery, 'minPrice' | 'maxPrice'>): string | null {
    if (query.minPrice && query.maxPrice) return `${euro(query.minPrice)} - ${euro(query.maxPrice)}`;
    if (query.minPrice) return `≥ ${euro(query.minPrice)}`;
    if (query.maxPrice) return `≤ ${euro(query.maxPrice)}`;
    return null;
}

/** The voice assistant's state, which the orb shows. */
export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

export const orbStateOf = (s: { isListening: boolean; isSpeaking: boolean; isSearching: boolean }): OrbState =>
    s.isListening ? 'listening' : s.isSpeaking ? 'speaking' : s.isSearching ? 'thinking' : 'idle';
