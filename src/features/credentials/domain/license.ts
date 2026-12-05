/** Licence verification: the countries an agent can be licensed in. */

export interface LicenseCountry {
  code: string;
  name: string;
}

export const LICENSE_COUNTRIES: readonly LicenseCountry[] = [
  { code: 'RS', name: 'Serbia' },
  { code: 'HR', name: 'Croatia' },
  { code: 'BA', name: 'Bosnia & Herzegovina' },
  { code: 'ME', name: 'Montenegro' },
  { code: 'MK', name: 'North Macedonia' },
  { code: 'AL', name: 'Albania' },
  { code: 'BG', name: 'Bulgaria' },
  { code: 'GR', name: 'Greece' },
  { code: 'RO', name: 'Romania' },
  { code: 'XK', name: 'Kosovo' },
  { code: 'SI', name: 'Slovenia' },
];

/** The country's English name, or the code when it isn't one of ours. */
export const licenseCountryName = (code: string): string => LICENSE_COUNTRIES.find(c => c.code === code)?.name || code;

/** A licence can be sent once both the number and the country are given. */
export const canSubmitLicense = (licenseNumber: string, country: string): boolean => !!licenseNumber.trim() && !!country;
