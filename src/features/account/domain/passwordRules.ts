/** The rules a new password must meet, as translation keys (in `account`) with their English text. */

export interface PasswordProblem {
  key: string;
  fallback?: string;
}

const SPECIAL = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

/** The first rule the password breaks, or null when it is strong enough. */
export const passwordProblem = (pw: string): PasswordProblem | null => {
  if (pw.length < 8) return { key: 'security.passwordMinLength', fallback: 'Password must be at least 8 characters' };
  if (!/[A-Z]/.test(pw)) return { key: 'security.passwordNeedsUppercase', fallback: 'Password must contain an uppercase letter' };
  if (!/[a-z]/.test(pw)) return { key: 'security.passwordNeedsLowercase', fallback: 'Password must contain a lowercase letter' };
  if (!/\d/.test(pw)) return { key: 'security.passwordNeedsNumber', fallback: 'Password must contain a number' };
  if (!SPECIAL.test(pw)) return { key: 'security.passwordNeedsSpecial', fallback: 'Password must contain a special character' };
  return null;
};

/** The new password and its repeat: the strength rules first, then that both match. */
export const newPasswordProblem = (pw: string, repeat: string): PasswordProblem | null =>
  passwordProblem(pw) ?? (pw !== repeat ? { key: 'security.passwordsDoNotMatch' } : null);
