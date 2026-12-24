/** Reading site settings by field name, and the email preview's fallback colours. */

/** A settings object (or a group inside it) read by field name. */
export const fieldsOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

/** A text field of the settings (or of a group in them), '' when unset. */
export const textOf = (value: unknown, field: string): string =>
  (fieldsOf(value)[field] as string | undefined) || '';

export type EmailPreviewTheme = 'light' | 'dark';

/** The colours the email preview uses where the settings have none. */
export const EMAIL_PREVIEW_DEFAULTS: Record<EmailPreviewTheme, Record<string, string>> = {
  light: { primary: '#0252CD', primaryDark: '#0142a8', accent: '#10b981', text: '#1f2937', textMuted: '#6b7280', background: '#ffffff', backgroundAlt: '#f9fafb' },
  dark: { primary: '#3b82f6', primaryDark: '#2563eb', accent: '#34d399', text: '#f9fafb', textMuted: '#9ca3af', background: '#111827', backgroundAlt: '#1f2937' },
};

/** The email template variables the settings feed. */
export const EMAIL_TEMPLATE_VARIABLES = [
  'companyName', 'companyNameFormatted', 'supportEmail', 'contactPhone', 'frontendUrl', 'backendUrl',
  'emailLogoUrl', 'emailFooterText', 'brandPrimary', 'brandAccent', 'brandText', 'brandBackground',
];
