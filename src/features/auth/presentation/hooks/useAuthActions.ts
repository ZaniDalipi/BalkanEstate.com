import { useEffect, useState } from 'react';
import type { Translate } from '../../domain/authValidation';
import type { AuthFields, AuthView } from './useAuthFields';

interface AuthActionsDeps {
    view: AuthView;
    isOpen: boolean;
    t: Translate;
    login: (email: string, password: string) => Promise<unknown>;
    signup: (email: string, password: string, options: { role: 'buyer'; phone: string }) => Promise<unknown>;
    requestPasswordReset: (email: string) => Promise<void>;
    onSignedIn: () => void;
    onResetSent: () => void;
}

/** Sending the sign-in, sign-up and reset forms: busy state and the server's error. */
export function useAuthActions({ view, isOpen, t, login, signup, requestPasswordReset, onSignedIn, onResetSent }: AuthActionsDeps) {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setError(null);
        setIsLoading(false);
    }, [isOpen, view]);

    const run = async (send: () => Promise<void>) => {
        setIsLoading(true);
        setError(null);
        try {
            await send();
        } catch (err) {
            setError(err instanceof Error ? err.message : t('auth:validation.genericError', 'An error occurred. Please try again.'));
        } finally {
            setIsLoading(false);
        }
    };

    const submitCredentials = (fields: AuthFields) => (e: React.FormEvent) => {
        e.preventDefault();
        if (!fields.validateForSubmit()) return;
        void run(async () => {
            if (view === 'login') await login(fields.email, fields.password);
            // Everyone signs up as a buyer; agents upgrade from their profile.
            else await signup(fields.email, fields.password, { role: 'buyer', phone: fields.fullPhone() });
            onSignedIn();
        });
    };

    const submitReset = (fields: AuthFields) => (e: React.FormEvent) => {
        e.preventDefault();
        if (!fields.validateResetEmail()) return;
        void run(async () => {
            await requestPasswordReset(fields.email);
            onResetSent();
        });
    };

    return { isLoading, setIsLoading, error, setError, submitCredentials, submitReset };
}
