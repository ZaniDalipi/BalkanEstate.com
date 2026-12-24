import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppleIcon, GoogleIcon } from '@/src/shared/icons';
import type { OAuthProviders, SocialProvider } from '../../../domain/oauthProviders';

const SocialButton: React.FC<{ icon: React.ReactNode; label: string, onClick: () => void, disabled: boolean }> = ({ icon, label, onClick, disabled }) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="w-full flex items-center justify-center gap-3 py-3.5 landscape:py-2 px-4
                   bg-white/60 backdrop-blur-sm border border-white/40
                   rounded-2xl hover:bg-white/80 hover:border-white/60
                   hover:shadow-lg  
                   transition-all duration-300 disabled:opacity-50
                   group"
    >
        <div className="w-6 h-6 transition-transform duration-300 ">{icon}</div>
        <span className="text-base font-semibold text-neutral-700">{label}</span>
    </button>
);

/** "Or continue with" and a button per social sign-in the server offers. */
const SocialSignIn: React.FC<{ providers: OAuthProviders; disabled: boolean; onPick: (provider: SocialProvider) => void }> = ({ providers, disabled, onPick }) => {
    const { t } = useTranslation(['auth']);
    if (!providers.google && !providers.apple) return null;
    return (
        <>
            <div className="my-6 landscape:my-3 flex items-center">
                <div className="flex-grow h-px bg-gradient-to-r from-transparent via-neutral-300/60 to-transparent"></div>
                <span className="flex-shrink mx-4 text-neutral-500 font-medium text-sm">{t('auth:login.orContinueWith')}</span>
                <div className="flex-grow h-px bg-gradient-to-r from-transparent via-neutral-300/60 to-transparent"></div>
            </div>
            <div className="space-y-3 landscape:space-y-0 landscape:grid landscape:grid-cols-2 landscape:gap-2">
                {providers.google && (
                    <SocialButton icon={<GoogleIcon/>} label={t('auth:login.google')} onClick={() => onPick('google')} disabled={disabled} />
                )}
                {providers.apple && (
                    <SocialButton icon={<AppleIcon className="text-black"/>} label={t('auth:login.apple')} onClick={() => onPick('apple')} disabled={disabled} />
                )}
            </div>
        </>
    );
};

export default SocialSignIn;
