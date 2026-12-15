import React from 'react';
import { useTranslation } from 'react-i18next';
import { XCircleIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';

const GLASS: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.7)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  boxShadow: '0 8px 32px rgba(31, 38, 135, 0.12), inset 0 0 60px rgba(255, 255, 255, 0.3), -6px 0 20px rgba(31, 38, 135, 0.06), 6px 0 20px rgba(31, 38, 135, 0.06)',
};

const SIZES = {
  desktop: {
    box: 'py-16 px-6', icon: 'w-14 h-14 mb-4', title: 'text-xl', text: 'text-neutral-500 mt-2 mb-6',
    button: 'px-6 py-3 hover:-translate-y-0.5',
  },
  phone: {
    box: 'py-8 px-5', icon: 'w-10 h-10 mb-2', title: 'text-base', text: 'text-sm text-neutral-500 mt-1 mb-4',
    button: 'px-5 py-2.5 text-sm active:bg-primary-dark touch-manipulation',
  },
} as const;

/** Nothing found: say so, and offer the way out (reset the filters). */
const EmptyResults: React.FC<{ variant: 'desktop' | 'phone'; onResetFilters: () => void }> = ({ variant, onResetFilters }) => {
  const { t } = useTranslation(['search', 'common']);
  const s = SIZES[variant];
  return (
    <div className={`text-center ${s.box} rounded-2xl relative overflow-hidden`} style={GLASS}>
      <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-blue-50/20 pointer-events-none" />
      <div className="relative z-10">
        <SoftIcon name="landmark" className={`${s.icon} mx-auto opacity-70`} />
        <h3 className={`${s.title} font-semibold text-neutral-800`}>{t('search:results.noResults')}</h3>
        <p className={s.text}>{t('search:results.tryDifferent')}</p>
        <button
          onClick={onResetFilters}
          className={`inline-flex items-center gap-2 ${s.button} bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40`}
        >
          <XCircleIcon className="w-5 h-5" />
          {t('search:filters.resetFilters', 'Reset Filters')}
        </button>
        <p className="text-xs text-neutral-400 mt-3">{t('search:results.resetHint', 'Reset filters to see all properties in this area')}</p>
      </div>
    </div>
  );
};

export default EmptyResults;
