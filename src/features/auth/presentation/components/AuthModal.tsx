import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { useAppContext } from '@/src/app/providers/AppContext';
import ConfirmationModal from '@/shared/components/ui/ConfirmationModal';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import SocialLoginPopup from './SocialLoginPopup';
import AuthModalFrame from './auth-modal/AuthModalFrame';
import AuthModalBrand from './auth-modal/AuthModalBrand';
import AuthTabs from './auth-modal/AuthTabs';
import FormError from './auth-modal/FormError';
import CredentialsForm from './auth-modal/CredentialsForm';
import SocialSignIn from './auth-modal/SocialSignIn';
import ForgotPasswordView from './auth-modal/ForgotPasswordView';
import ForgotPasswordSuccess from './auth-modal/ForgotPasswordSuccess';
import { useRememberSignInOrigin } from '../hooks/useRememberSignInOrigin';
import { useAuthFields, type AuthView } from '../hooks/useAuthFields';
import { useAuthActions } from '../hooks/useAuthActions';
import { useSocialSignIn } from '../hooks/useSocialSignIn';
import { useOAuthProviders } from '../hooks/useOAuthProviders';
import type { Translate } from '../../domain/authValidation';
import { dialogActions, useDialogs } from '@/src/app/store/dialogsStore';

/**
 * The sign-in window: sign in, sign up, reset the password. It is an overlay,
 * not a page: opening it leaves the URL alone. `/login` and `/register` open
 * it over the search page; closing it there moves the URL on to that page.
 */
const AuthModal: React.FC = () => {
    const { t: rawT } = useTranslation(['auth', 'common', 'modals']);
    const t = rawT as unknown as Translate;
    const { login, signup, requestPasswordReset, loginWithSocial } = useAppContext();
    const view = useDialogs((d) => d.authModalView) as AuthView;
    const isOpen = useDialogs((d) => d.isAuthModalOpen);
    const setView = (next: AuthView) => dialogActions.setAuthView(next);
    useRememberSignInOrigin();
    const { pathname } = useLocation();
    const dialogRef = useRef<HTMLDivElement>(null);
    const [confirmingClose, setConfirmingClose] = useState(false);

    const actions = useAuthActions({
        view, isOpen, t, login, signup, requestPasswordReset,
        onSignedIn: () => closeModal(),
        onResetSent: () => setView('forgotPasswordSuccess'),
    });
    const fields = useAuthFields(view, isOpen, t, () => actions.setError(null));
    const social = useSocialSignIn(loginWithSocial, actions.setIsLoading);
    const providers = useOAuthProviders();

    // Closes the window and clears the form. Leaves the URL alone: after a
    // successful sign-in, the sign-in flow has already sent the user on.
    const closeModal = () => {
        dialogActions.closeAuth();
        fields.clear();
    };

    // The user dismissed the window without signing in.
    const dismiss = () => {
        if (/\/(login|register)\/?$/.test(pathname)) navigate(paths.search(), { replace: true });
        closeModal();
    };
    const requestClose = () => (fields.hasUnsavedChanges ? setConfirmingClose(true) : dismiss());
    useEscapeLayer(dialogRef, requestClose, !confirmingClose);

    const content = (() => {
        switch (view) {
            case 'login':
            case 'signup':
                return (
                    <>
                        <AuthTabs view={view} onSelect={setView} />
                        <FormError message={actions.error} animated />
                        <CredentialsForm
                            view={view}
                            fields={fields}
                            isLoading={actions.isLoading}
                            onSubmit={actions.submitCredentials(fields)}
                            onForgotPassword={() => setView('forgotPassword')}
                        />
                        <SocialSignIn providers={providers} disabled={actions.isLoading} onPick={social.open} />
                    </>
                );
            case 'forgotPassword':
                return (
                    <ForgotPasswordView
                        fields={fields}
                        error={actions.error}
                        isLoading={actions.isLoading}
                        onSubmit={actions.submitReset(fields)}
                        onBack={() => setView('login')}
                    />
                );
            case 'forgotPasswordSuccess':
                return <ForgotPasswordSuccess email={fields.email} onBack={() => setView('login')} />;
            default:
                return null;
        }
    })();

    return (
        <>
            {social.provider && (
                <SocialLoginPopup
                    provider={social.provider}
                    onSuccess={() => social.provider && social.start(social.provider)}
                    onClose={social.close}
                />
            )}

            <ConfirmationModal
                isOpen={confirmingClose}
                onClose={() => setConfirmingClose(false)}
                onConfirm={() => { setConfirmingClose(false); dismiss(); }}
                title={t('confirmation.unsavedChanges.title', 'Unsaved Changes')}
                message={t('confirmation.unsavedChanges.message', 'You have unsaved changes. Are you sure you want to leave?')}
                confirmLabel={t('confirmation.unsavedChanges.confirm', 'Discard')}
                cancelLabel={t('common.cancel', 'Keep Editing')}
                type="danger"
                cancelPrimary
            />

            <AuthModalFrame dialogRef={dialogRef} onCloseClick={requestClose}>
                <AuthModalBrand view={view} />
                <div className="landscape:min-w-0">{content}</div>
            </AuthModalFrame>
        </>
    );
};

export default AuthModal;
