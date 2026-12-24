import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogoIcon } from '@/src/shared/icons';
import type { AuthView } from '../../hooks/useAuthFields';

/**
 * The floating logo and the view's title. Phone held sideways: a wide card,
 * brand on the left and the form on the right, so every field shows at once.
 */
const AuthModalBrand: React.FC<{ view: AuthView }> = ({ view }) => {
    const { t } = useTranslation(['auth']);
    return (
        <div className="landscape:flex landscape:flex-col landscape:items-center landscape:justify-center">
            <div className="flex justify-center items-center mb-6 pt-4 md:pt-0 landscape:mb-3 landscape:pt-0">
                <div className="relative group">
                    {/* Outer glow rings */}
                    <div className="absolute inset-0 rounded-2xl bg-primary/40 blur-xl opacity-60 group-hover:opacity-80 transition-opacity duration-500 " style={{ animationDuration: '3s' }} />
                    <div className="absolute -inset-1 rounded-2xl bg-primary/20 blur-lg opacity-40 " style={{ animationDuration: '4s', animationDelay: '0.5s' }} />

                    <div
                        className="relative p-4 landscape:p-2 rounded-2xl bg-white/90 backdrop-blur-md border border-white/60 shadow-lg "
                        style={{
                            animation: 'float 4s ease-in-out infinite',
                        }}
                    >
                        {/* Inner shine effect */}
                        <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-transparent to-white/40 pointer-events-none rounded-2xl" />

                        <div className="absolute bottom-3 left-3 w-1.5 h-1.5 bg-primary rounded-full opacity-50 " style={{ animationDuration: '2.5s', animationDelay: '0.5s' }} />

                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 landscape:w-16 landscape:h-16 flex items-center justify-center">
                            <LogoIcon className="w-full h-full drop-shadow-md" />
                        </div>
                    </div>
                </div>
            </div>

            <h2 className="text-xl sm:text-2xl landscape:text-lg font-bold text-neutral-800 text-center mb-6 landscape:mb-0">
                {view === 'login' ? t('auth:login.subtitle') :
                 view === 'signup' ? t('auth:signup.subtitle') : ''}
            </h2>
        </div>
    );
};

export default AuthModalBrand;
