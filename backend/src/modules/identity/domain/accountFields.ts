import { bad, email, good, list, oneOf, optional, readFields, text, type Reader } from '../../../shared/validation';

/** The roles somebody can take by themselves. Admin roles are only given by an admin. */
export const SELF_SERVICE_ROLES = ['buyer', 'private_seller', 'agent'] as const;

/** As it was sent; `phoneAfter` decides what becomes of it, because that depends on the role and the number before. */
const sentPhone: Reader<string | undefined> = (raw) => (raw === '' ? good('') : optional(text({ max: 40 }))(raw));

/** A photo address on the web or on this site; never `javascript:` or `data:`. */
const webAddress: Reader<string> = (raw) => {
  const value = text({ max: 2000 })(raw);
  return value.ok && /^(?:https?:\/\/|\/(?!\/))[^\s"'<>]+$/i.test(value.value) ? value : bad('must be a web address');
};

/** Characters nobody sees: joiners, soft hyphens, text direction marks and letters drawn as nothing. */
const INVISIBLE = /[\p{Cf}\u115F\u1160\u2800\u3164\uFFA0]/gu;

/** So that nobody can look exactly like somebody else, or turn the text around their name. */
export const cleanName = (raw: string): string => raw.normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').replace(INVISIBLE, '');

const personName: Reader<string> = (raw) => text({ max: 120 })(typeof raw === 'string' ? cleanName(raw) : raw);

const licence = text({ min: 5, max: 30, pattern: /^[A-Z0-9-]+$/i });
const inviteCode = text({ max: 60 });
const languages = list(text({ max: 40 }), { max: 20 });

/**
 * Everything a new account may set about itself. Verification, subscription,
 * credits, limits, agency ownership and moderation flags are not here, so
 * sending them changes nothing.
 */
export const readSignup = (body: unknown) => readFields(body, {
  email: email(),
  name: personName,
  phone: sentPhone,
  licenseNumber: optional(licence),
  agencyInvitationCode: optional(inviteCode),
  languages: optional(languages),
});

/** What an account may change in its own profile. */
export const readProfile = (body: unknown) => readFields(body, {
  name: optional(personName),
  phone: sentPhone,
  city: optional(text({ max: 120 })),
  country: optional(text({ max: 120 })),
  address: (raw) => (raw === '' ? good('') : optional(text({ max: 300 }))(raw)),
  avatarUrl: optional(webAddress),
  gender: optional(oneOf(['male', 'female', 'other'])),
});

export const readRoleChange = (body: unknown) => readFields(body, {
  licenseNumber: optional(text({ max: 40 })),
  licenseCountry: optional(text({ max: 60 })),
  agencyInvitationCode: optional(inviteCode),
  languages: optional(languages),
  phone: sentPhone,
});

/** An encryption key for messages: a public JWK and nothing private in it. */
export const readPublicKey = (raw: unknown): string | null => {
  if (typeof raw !== 'string' || raw.length > 4_000) return null;
  try {
    const key: unknown = JSON.parse(raw);
    if (typeof key !== 'object' || key === null || Array.isArray(key)) return null;
    return 'kty' in key && !('d' in key) ? raw : null;
  } catch {
    return null;
  }
};
