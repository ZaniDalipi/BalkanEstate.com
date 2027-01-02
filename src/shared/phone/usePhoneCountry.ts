import { useEffect, useRef, useState } from 'react';
import { ALL_PHONE_COUNTRY_CODES, getCachedDefaultPhoneCode } from '@/constants/phoneCountryCodes';
import { parsePhoneValue } from './phoneNumber';

/**
 * Best-effort guess of the visitor's dial code from their browser locale
 * (no geolocation permission needed, works offline). Returns null when the
 * region can't be resolved or isn't in our supported list — callers fall back.
 */
function guessDialCodeFromLocale(): string | null {
  if (typeof navigator === 'undefined') return null;
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const lang of langs) {
    if (!lang) continue;
    let region: string | undefined;
    try {
      const loc = new Intl.Locale(lang);
      region = (loc.maximize?.().region || loc.region) ?? undefined;
    } catch {
      region = lang.split('-')[1]?.toUpperCase();
    }
    if (!region) continue;
    const match = ALL_PHONE_COUNTRY_CODES.find(c => c.country === region);
    if (match) return match.code;
  }
  return null;
}

/** The country shown in a phone field: the number's own, else the caller's, else where the visitor seems to be, until they choose. */
export function usePhoneCountry(value: string, defaultCountryCode?: string) {
  const isEmpty = !value?.trim();
  const [country, setCountry] = useState<string>(() =>
    (isEmpty && (defaultCountryCode || guessDialCodeFromLocale())) || parsePhoneValue(value).countryCode);
  // Once the person chose a country or typed, nothing found out later replaces it.
  const isChosen = useRef(false);

  // A number that arrives from outside, such as a saved profile, brings its country.
  useEffect(() => { if (!isEmpty) setCountry(parsePhoneValue(value).countryCode); }, [value, isEmpty]);

  useEffect(() => {
    if (!isEmpty) return undefined;
    let cancelled = false;
    void getCachedDefaultPhoneCode().then((code) => { if (!cancelled && !isChosen.current) setCountry(code); });
    return () => { cancelled = true; };
    // Only for a field that starts empty.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (code: string): void => { isChosen.current = true; setCountry(code); };
  const keep = (): void => { isChosen.current = true; };
  return { country, choose, keep };
}
