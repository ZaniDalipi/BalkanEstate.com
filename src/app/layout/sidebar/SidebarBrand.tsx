import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogoIcon, XMarkIcon } from '@/src/shared/icons';
import { preloadHandlers } from './navPreload';

/** The logo (to the home page) and, on a phone, the close button. */
export const SidebarBrand: React.FC<{ onHome: () => void; onClose: () => void }> = ({ onHome, onClose }) => {
  const { t } = useTranslation(['nav', 'common', 'auth']);
  return (
    <div className="flex items-center justify-between p-3 h-[56px] landscape:h-11 border-b border-neutral-200 flex-shrink-0 md:justify-center group-hover:md:justify-start">
        <button
            onClick={onHome}
            {...preloadHandlers('home')}
            className="flex items-center space-x-2"
            aria-label={t('nav:goToHome', 'Go to home page')}
        >
            <LogoIcon className="w-7 h-7 text-primary flex-shrink-0" aria-hidden="true" />
            {/* A span, not an h1: the sidebar is on every page, and the
                page's own heading should be its only h1. */}
            <span className="text-lg font-bold text-neutral-800 dock-label md:hidden group-hover:md:inline whitespace-nowrap">
                Balkan<span className="text-primary">Estate</span><sup className="text-primary text-xs font-bold ml-0.5">AI</sup>
            </span>
        </button>
        <button
            onClick={onClose}
            className="md:hidden p-1 text-neutral-700 hover:text-neutral-800"
            aria-label={t('nav:closeMenu', 'Close navigation menu')}
        >
            <XMarkIcon className="w-5 h-5" aria-hidden="true" />
        </button>
    </div>
  );
};
