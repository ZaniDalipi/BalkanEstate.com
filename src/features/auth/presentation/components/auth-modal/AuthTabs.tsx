import React from 'react';
import { useTranslation } from 'react-i18next';

const tabClass = (active: boolean) => `w-1/2 px-4 py-2.5 landscape:py-1.5 rounded-xl text-base landscape:text-sm font-semibold transition-all duration-300 ${
    active
        ? 'bg-white/90 text-primary shadow-lg  '
        : 'text-neutral-600 hover:bg-white/40'
}`;

/** The sign-in / sign-up switch. */
const AuthTabs: React.FC<{ view: 'login' | 'signup'; onSelect: (view: 'login' | 'signup') => void }> = ({ view, onSelect }) => {
    const { t } = useTranslation(['auth']);
    return (
        <div className="bg-white/30 backdrop-blur-md p-1.5 landscape:p-1 rounded-2xl flex items-center space-x-1 border border-white/40 shadow-inner mb-6 landscape:mb-3 landscape:mr-10">
            <button onClick={() => onSelect('login')} className={tabClass(view === 'login')}>
                {t('auth:login.title')}
            </button>
            <button onClick={() => onSelect('signup')} className={tabClass(view === 'signup')}>
                {t('auth:signup.title')}
            </button>
        </div>
    );
};

export default AuthTabs;
