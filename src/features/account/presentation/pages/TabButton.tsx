import React from 'react';
import { localizePath } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { slugOfTab, type AccountTab } from '../../domain/accountTabs';

interface Props {
  tab: AccountTab;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onOpen: (tab: AccountTab) => void;
  hasUnread?: boolean;
  badgeCount?: number;
}

/** A sidebar link to a tab (a real link, opened in place), with an unread dot or a count. */
const TabButton: React.FC<Props> = ({ tab, label, icon, isActive, onOpen, hasUnread, badgeCount }) => (
  <a
    href={localizePath(paths.account(slugOfTab(tab)))}
    onClick={(e) => { e.preventDefault(); onOpen(tab); }}
    aria-current={isActive ? 'page' : undefined}
    className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all w-full text-left backdrop-blur-sm border ${
      isActive ? 'bg-white/60 text-primary-dark border-white/60 shadow-sm' : 'text-neutral-600 hover:bg-white/40 border-transparent hover:border-white/30'}`}
  >
    {icon}
    <span className="flex-1">{label}</span>
    {hasUnread && <span className="w-2.5 h-2.5 bg-red-500 rounded-full flex-shrink-0 animate-pulse" />}
    {!!badgeCount && (
      <span className="min-w-[1.5rem] h-6 px-1.5 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
        {badgeCount > 99 ? '99+' : badgeCount}
      </span>
    )}
  </a>
);

export default TabButton;
