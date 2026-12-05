/**
 * account: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
// The built avatar, drawn wherever a user has no photo (DefaultAvatar).
export { getDefaultAvatarOptions, parseAvatarOptions } from './domain/avatarOptions';
export type { AvatarOptions } from './domain/avatarOptions';
export { buildAvatarUrl } from './presentation/avatar/buildAvatarUrl';
