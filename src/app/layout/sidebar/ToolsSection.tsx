import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppView } from '@/src/shared/types/models';
import { ChevronDownIcon, ChevronUpIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { NavImage } from './NavImage';
import { preloadHandlers } from './navPreload';

/** "Extras": an expandable group with the valuation and the mortgage calculator. */
export const ToolsSection: React.FC<{
  activeView: AppView;
  onNavClick: (view: AppView) => void;
}> = ({ activeView, onNavClick }) => {
  const { t } = useTranslation(['nav']);
  const [isExpanded, setIsExpanded] = useState(false);

  const toolItems = [
    { view: 'valuation' as AppView, label: t('nav:valuation'), icon: <SoftIcon name="moneybag" className="nav-dock-icon w-6 h-6 max-w-none -m-0.5" /> },
    { view: 'mortgage-calculator' as AppView, label: t('nav:mortgageCalculator'), icon: <SoftIcon name="calculator" className="nav-dock-icon w-6 h-6 max-w-none -m-0.5" /> },
  ];

  const isToolActive = toolItems.some(item => item.view === activeView);

  return (
    <div className="mt-1">
      {/* Tools Header - Expandable */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left md:justify-center group-hover:md:justify-start min-h-[44px] landscape:min-h-[36px] ${
          isToolActive ? 'bg-primary-light text-primary-dark' : 'text-neutral-700 hover:bg-neutral-100'
        }`}
      >
        <div className="w-5 h-5 flex-shrink-0" aria-hidden="true">
          <NavImage name="tools" />
        </div>
        <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm flex-1">{t('nav:extras')}</span>
        <div className="md:hidden group-hover:md:block">
          {isExpanded ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
        </div>
      </button>

      {/* Expandable Items */}
      <div className={`overflow-hidden transition-all duration-200 ${isExpanded ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="pl-4 space-y-0.5 pt-0.5">
          {toolItems.map(item => (
            <button
              key={item.view}
              onClick={() => onNavClick(item.view)}
              {...preloadHandlers(item.view)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition-colors w-full text-left md:justify-center group-hover:md:justify-start text-sm ${
                activeView === item.view
                  ? 'bg-primary-light text-primary-dark'
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <div className={`w-4 h-4 flex-shrink-0 ${activeView === item.view ? 'text-primary' : 'text-neutral-600'}`}>
                {item.icon}
              </div>
              <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
