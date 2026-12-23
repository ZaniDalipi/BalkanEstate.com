/** The password rules shared by sign-up and reset (they match the server's). */
export interface PasswordRequirements {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
  noSequential: boolean;
  notCommon: boolean;
}

/** Common weak passwords, matched anywhere in the password, case ignored. */
export const COMMON_PASSWORDS = [
  'password', 'Password1', 'Password123', '12345678', 'qwerty',
  'abc123', 'password1', 'letmein', 'welcome', 'monkey',
  '1q2w3e4r', 'qwertyuiop', 'admin', 'root', 'user',
  'passw0rd', 'p@ssword', 'p@ssw0rd',
];

const SEQUENCES = ['0123456789', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** The first three-character run (123, abc, qwe …) in the password, or null. */
export function findSequentialCharacters(password: string): string | null {
  const lower = password.toLowerCase();
  for (const seq of SEQUENCES) {
    for (let i = 0; i < seq.length - 2; i++) {
      const run = seq.substring(i, i + 3);
      if (lower.includes(run)) return run;
    }
  }
  return null;
}

/** The common password the password contains, or null. */
export function getCommonPasswordMatch(password: string): string | null {
  const lower = password.toLowerCase();
  return COMMON_PASSWORDS.find(weak => lower.includes(weak.toLowerCase())) || null;
}

export function checkPasswordRequirements(password: string): PasswordRequirements {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    noSequential: findSequentialCharacters(password) === null,
    notCommon: getCommonPasswordMatch(password) === null,
  };
}

export const meetsAllRequirements = (requirements: PasswordRequirements): boolean =>
  Object.values(requirements).every(Boolean);
