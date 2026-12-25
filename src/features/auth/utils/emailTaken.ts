/** The server's answer when somebody registers with an address that already has an account. */
export const isEmailTakenError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'EMAIL_TAKEN';

const plain = (email: string): string => email.trim().toLowerCase();

/** Whether two spellings are one address, the way the server compares them. */
export const sameEmail = (a: string, b: string): boolean => plain(a) === plain(b);
