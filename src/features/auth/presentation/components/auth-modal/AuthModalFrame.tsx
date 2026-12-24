import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';

/**
 * The frosted window over a tinted backdrop, with its close button. A click
 * outside does not close it (a half-filled form is not lost by accident).
 */
interface AuthModalFrameProps {
    dialogRef: React.RefObject<HTMLDivElement>;
    onCloseClick: () => void;
    children: React.ReactNode;
}

const AuthModalFrame: React.FC<AuthModalFrameProps> = ({ dialogRef, onCloseClick, children }) => {
    const { t } = useTranslation(['auth']);
    return (
        <>
            {/* CSS Keyframes for magical animations */}
            <style>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-8px); }
                }
                @keyframes shimmer {
                    0% { background-position: -200% 0; }
                    100% { background-position: 200% 0; }
                }
            `}</style>

            <div
                className="fixed inset-0 z-[5000] flex justify-center items-start md:items-center landscape:items-center p-0 md:p-4 landscape:p-2 overflow-y-auto overflow-x-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="absolute inset-0 bg-primary/20 backdrop-blur-md" />

                <div
                    ref={dialogRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label={t('auth:login.title')}
                    className="relative bg-white/80 backdrop-blur-md w-full min-h-screen
                               md:min-h-0 md:h-auto md:max-w-md md:max-h-[90vh]
                               landscape:min-h-0 landscape:h-auto landscape:max-w-3xl landscape:max-h-[calc(100dvh-1rem)]
                               landscape:rounded-2xl landscape:my-2
                               md:rounded-2xl md:shadow-lg md:shadow-black/20
                               md:border md:border-white/50
                               flex flex-col md:my-4 overflow-y-auto
                               animate-in fade-in-0 zoom-in-95 duration-300"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/50 via-transparent to-white/30 pointer-events-none" />

                    <button
                        onClick={onCloseClick}
                        className="absolute z-10 p-2 rounded-full
                                   bg-white/60 backdrop-blur-sm border border-white/50
                                   text-neutral-500 hover:text-neutral-800 hover:bg-white/80
                                   transition-all duration-300  active:scale-95
                                   shadow-lg shadow-black/5"
                        style={{
                            top: 'calc(1rem + env(safe-area-inset-top, 0px))',
                            right: 'calc(1rem + env(safe-area-inset-right, 0px))',
                        }}
                        aria-label={t('auth:validation.closeAuthModal', 'Close authentication modal')}
                    >
                        <XMarkIcon className="w-5 h-5" />
                    </button>

                    <div
                        className="relative p-6 sm:p-8 w-full max-w-md mx-auto pb-16 md:pb-8
                                   landscape:max-w-none landscape:grid landscape:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] landscape:gap-6 landscape:items-center landscape:px-6 landscape:pb-5"
                        style={{ paddingTop: 'calc(1.5rem + env(safe-area-inset-top, 0px))' }}
                    >
                        {children}
                    </div>
                </div>
            </div>
        </>
    );
};

export default AuthModalFrame;
