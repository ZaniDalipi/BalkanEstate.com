import { useQuery } from '@tanstack/react-query';
import { getAvailableOAuthProviders } from '../../data/authApi';
import { authKeys } from '../../data/authKeys';
import { NO_OAUTH_PROVIDERS, type OAuthProviders } from '../../domain/oauthProviders';

/** The social sign-ins the server offers (none until known, or if it can't say). */
export function useOAuthProviders(): OAuthProviders {
    const { data } = useQuery({
        queryKey: authKeys.oauthProviders(),
        queryFn: getAvailableOAuthProviders,
        staleTime: Infinity,
    });
    return data ?? NO_OAUTH_PROVIDERS;
}
