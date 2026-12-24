import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

/** Folds the desktop filter panel; while folded, a badge counts the basic filters set. */
const FiltersToggle: React.FC<{ isCollapsed: boolean; activeCount: number; onToggle: () => void }> = ({ isCollapsed, activeCount, onToggle }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <div className="px-4 pt-2 pb-1 flex-shrink-0 landscape:order-2 landscape:flex-1 landscape:min-w-[6.5rem] landscape:p-0">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-3 py-2 landscape:px-2 landscape:py-1 rounded-lg bg-neutral-50 border border-neutral-200 hover:bg-neutral-100 transition-colors"
        aria-expanded={!isCollapsed}
        aria-controls="desktop-filter-panel"
      >
        <div className="flex items-center gap-2">
          <SoftIcon name="sliders" className="w-5 h-5 landscape:w-4 landscape:h-4" />
          <span className="text-sm landscape:text-[0.6875rem] font-semibold text-neutral-700">{t('search:filters.filters', 'Filters')}</span>
          {isCollapsed && activeCount > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold text-white bg-primary rounded-full">
              {activeCount}
            </span>
          )}
        </div>
        <ChevronDownIcon className={`w-4 h-4 text-neutral-500 transition-transform duration-[600ms] ${isCollapsed ? '' : 'rotate-180'}`} />
      </button>
    </div>
  );
};

export default FiltersToggle;
