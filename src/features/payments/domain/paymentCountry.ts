/** The country a payment is made from: the profile's country, else the browser's language, else Greece. */

const LANGUAGE_TO_COUNTRY: Record<string, string> = {
  sq: 'AL',
  sr: 'RS',
  mk: 'MK',
  bs: 'BA',
  hr: 'HR',
  me: 'ME',
  bg: 'BG',
  ro: 'RO',
  el: 'GR',
  en: 'GR', // English in the Balkans: Greece (an EU country)
};

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  Albania: 'AL',
  Serbia: 'RS',
  'North Macedonia': 'MK',
  Macedonia: 'MK',
  'Bosnia and Herzegovina': 'BA',
  Bosnia: 'BA',
  Croatia: 'HR',
  Montenegro: 'ME',
  Bulgaria: 'BG',
  Romania: 'RO',
  Greece: 'GR',
  Kosovo: 'XK',
};

const REGION_CODES = ['AL', 'RS', 'MK', 'BA', 'HR', 'ME', 'BG', 'RO', 'GR', 'XK'];

/** The browser's language settings (`navigator.language` / `navigator.languages`). */
export interface BrowserLanguages {
  language?: string;
  languages?: readonly string[];
}

export function detectPaymentCountry(profileCountry: string | undefined, browser: BrowserLanguages): string {
  if (profileCountry) {
    if (COUNTRY_NAME_TO_CODE[profileCountry]) return COUNTRY_NAME_TO_CODE[profileCountry];
    if (profileCountry.length === 2) return profileCountry.toUpperCase();
  }
  const browserLang = browser.language?.split('-')[0]?.toLowerCase();
  if (browserLang && LANGUAGE_TO_COUNTRY[browserLang]) return LANGUAGE_TO_COUNTRY[browserLang];
  for (const lang of browser.languages || []) {
    const langCode = lang.split('-')[0].toLowerCase();
    if (LANGUAGE_TO_COUNTRY[langCode]) return LANGUAGE_TO_COUNTRY[langCode];
    const countryPart = lang.split('-')[1]?.toUpperCase();
    if (countryPart && REGION_CODES.includes(countryPart)) return countryPart;
  }
  return 'GR';
}

/** The language sent with a payment: the browser's, without the region. */
export const paymentLanguage = (browser: BrowserLanguages): string => browser.language?.split('-')[0] || 'en';
