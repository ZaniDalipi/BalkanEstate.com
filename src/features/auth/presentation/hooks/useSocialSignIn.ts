import { useCallback, useRef, useState } from 'react';
import type { SocialProvider } from '../../domain/oauthProviders';

/**
 * The social sign-in popup: which provider it is open for, and starting the
 * provider's redirect once (a second navigation is never wanted: in a PWA it
 * showed up as the sign-in looping through several redirects).
 */
export function useSocialSignIn(loginWithSocial: (provider: SocialProvider) => void, setBusy: (busy: boolean) => void) {
    const [provider, setProvider] = useState<SocialProvider | null>(null);
    const started = useRef(false);

    const open = (next: SocialProvider) => {
        setBusy(true);
        setProvider(next);
    };

    const start = useCallback((next: SocialProvider) => {
        if (started.current) return;
        started.current = true;
        // The provider's callback page finishes the sign-in.
        loginWithSocial(next);
    }, [loginWithSocial]);

    const close = useCallback(() => {
        started.current = false;
        setProvider(null);
        setBusy(false);
    }, [setBusy]);

    return { provider, open, start, close };
}
