import React from 'react';
import { useTranslation } from 'react-i18next';

const STYLE = {
  desktop: {
    track: 'bg-neutral-100 p-1 landscape:p-0.5 rounded-full flex items-center space-x-1 border border-neutral-200 shadow-sm max-w-sm mx-auto landscape:mx-0',
    button: 'w-1/2 landscape:w-auto px-4 py-2 landscape:px-2.5 landscape:py-1 rounded-full text-sm landscape:text-[0.6875rem] whitespace-nowrap font-semibold transition-all duration-300 flex items-center justify-center gap-2',
  },
  phone: {
    track: 'bg-neutral-100 p-1 rounded-full flex items-center space-x-1 border border-neutral-200 shadow-sm max-w-sm mx-auto',
    button: 'w-1/2 px-4 py-2 landscape:py-1 rounded-full text-sm landscape:text-xs font-semibold transition-all duration-300 flex items-center justify-center gap-2',
  },
} as const;

const ON = 'bg-white text-primary shadow';
const OFF = 'text-neutral-600 hover:bg-neutral-200';

/**
 * Search / AI search. A visitor's AI button asks them to sign in instead
 * of switching.
 */
const SearchModeSwitch: React.FC<{
  variant: 'desktop' | 'phone';
  searchMode: 'manual' | 'ai';
  onSearchModeChange: (mode: 'manual' | 'ai') => void;
  isAuthenticated: boolean;
  onOpenAuthModal?: () => void;
}> = ({ variant, searchMode, onSearchModeChange, isAuthenticated, onOpenAuthModal }) => {
  const { t } = useTranslation(['search', 'common']);
  const s = STYLE[variant];
  return (
    <div className={s.track}>
      <button onClick={() => onSearchModeChange('manual')} className={`${s.button} ${searchMode === 'manual' ? ON : OFF}`}>{t('search:title')}</button>
      {isAuthenticated ? (
        <button onClick={() => onSearchModeChange('ai')} className={`${s.button} ${searchMode === 'ai' ? ON : OFF}`}> {t('search:ai.title')}</button>
      ) : (
        <button onClick={() => onOpenAuthModal?.()} className={`${s.button} ${OFF}`} title={t('search:ui.propertyList.signInToAccessAi', 'Sign in to access AI search')}>
          {variant === 'phone' && ' '}{t('search:ai.title')}
        </button>
      )}
    </div>
  );
};

export default SearchModeSwitch;
