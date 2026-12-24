/**
 * users: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export {
  DEFAULT_EMAIL_PREFERENCES,
  type IEmailPreferences,
  type IUser,
  OPTIONAL_EMAIL_PREFERENCE_KEYS,
  type OptionalEmailPreferenceKey,
  default as User,
} from './infrastructure/models/User';
