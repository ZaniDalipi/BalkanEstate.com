/** Query keys of the credentials feature. */
export const credentialKeys = {
  all: ['credentials'] as const,
  licenseFormatHint: (country: string) => ['credentials', 'licenseFormatHint', country] as const,
};
