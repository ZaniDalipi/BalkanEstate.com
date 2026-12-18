/** Server error code → message key, read from statusCode/code, never message text. */
export function consultationErrorKey(err: unknown): { key: string; fallback: string; field?: string } {
  const e = (err ?? {}) as { code?: string | null; statusCode?: number; details?: { field?: string } };
  switch (e.code) {
    case 'EMAIL_NOT_VERIFIED': return { key: 'v2.lead.errors.emailNotVerified', fallback: 'Please verify your email address first, then send your request.' };
    case 'DUPLICATE_REQUEST': return { key: 'v2.lead.errors.duplicate', fallback: 'You have already sent a request for this property.' };
    case 'FEATURE_DISABLED': return { key: 'v2.lead.errors.disabled', fallback: 'Consultation requests are not available in this market yet.' };
    case 'CONSENT_REQUIRED':
    case 'INVALID_INPUT': return { key: 'v2.lead.errors.invalid', fallback: 'Please check the highlighted field.', field: e.details?.field };
    default:
      if (e.statusCode === 429) return { key: 'v2.lead.errors.tooMany', fallback: 'Too many requests. Please try again later.' };
      return { key: 'v2.lead.errors.generic', fallback: 'Your request could not be sent. Please try again.' };
  }
}
