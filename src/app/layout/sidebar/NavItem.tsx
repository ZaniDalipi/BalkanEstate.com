import React from 'react';
import type { AppView } from '@/src/shared/types/models';
import { preloadHandlers } from './navPreload';

/** One drawer entry: active state, an unread badge, and the page's code warmed on intent. */
export const NavItem: React.FC<{
  view: AppView;
  label: string;
  icon: React.ReactNode;
  activeView: AppView;
  onClick: (view: AppView) => void;
  badge?: number;
}> = ({ view, label, icon, activeView, onClick, badge }) => {
  const isActive = view === activeView;
  return (
    <button
      onClick={() => onClick(view)}
      {...preloadHandlers(view)}
      aria-label={badge && badge > 0 ? `${label} (${badge} unread)` : label}
      aria-current={isActive ? 'page' : undefined}
      className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left md:justify-center group-hover:md:justify-start relative min-h-[44px] landscape:min-h-[36px] ${
        isActive
          ? 'bg-primary-light text-primary-dark'
          : 'text-neutral-700 hover:bg-neutral-100'
      }`}
    >
      <div className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-primary' : 'text-neutral-700'} relative`} aria-hidden="true">
        {icon}
        {badge && badge > 0 && (
          <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ring-2 ring-white shadow" aria-hidden="true">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>
      <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{label}</span>
    </button>
  );
};
