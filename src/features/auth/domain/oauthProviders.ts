/** The social sign-ins the app offers. */
export type SocialProvider = 'google' | 'apple';

export interface OAuthProviders {
  google: boolean;
  apple: boolean;
}

export const NO_OAUTH_PROVIDERS: OAuthProviders = { google: false, apple: false };

/** Which social sign-ins the server turned on: only an explicit `true` counts. */
export function readOAuthProviders(response: unknown): OAuthProviders {
  const providers = (response as { providers?: Record<string, unknown> } | null)?.providers;
  return { google: providers?.google === true, apple: providers?.apple === true };
}
